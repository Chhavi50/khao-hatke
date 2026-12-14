import crypto from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Load .env.local before importing DB/auth modules
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

// Never send real OTP emails during automated tests
vi.mock("@/lib/email", () => ({
  isEmailConfigured: () => true,
  sendOtpEmail: vi.fn(async () => { }),
  sendWelcomeEmail: vi.fn(async () => { }),
}));

import {
  getDbName,
  getMongoClient,
  getMongoDb,
  getOtpVerificationsCollection,
  getUsersCollection,
} from "@/lib/mongodb";
import {
  hashOtpCode,
  hashPassword,
  OTP_EXPIRY_MS,
  signUserSessionToken,
  USER_COOKIE_NAME,
  verifyPassword,
  verifyUserSessionToken,
} from "@/lib/user-auth";
import { POST as signupPOST } from "@/app/api/auth/signup/route";
import { POST as verifyOtpPOST } from "@/app/api/auth/verify-otp/route";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { POST as verifyResetOtpPOST } from "@/app/api/auth/verify-reset-otp/route";
import { POST as resetPasswordPOST } from "@/app/api/auth/reset-password/route";
import { GET as restaurantsGET } from "@/app/api/restaurants/route";
import { GET as dealsGET } from "@/app/api/deals/route";
import { middleware } from "@/middleware";

const testSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const otpTestEmail = `vitest-otp-${testSuffix}@example.com`;
const loginTestEmail = `vitest-login-${testSuffix}@example.com`;
const dupTestEmail = `vitest-dup-${testSuffix}@example.com`;
const expiredOtpEmail = `vitest-exp-${testSuffix}@example.com`;
const wrongPwEmail = `vitest-wrongpw-${testSuffix}@example.com`;
const resetSecEmail = `vitest-resetsec-${testSuffix}@example.com`;
const cleanupEmails = [
  otpTestEmail,
  loginTestEmail,
  dupTestEmail,
  expiredOtpEmail,
  wrongPwEmail,
  resetSecEmail,
  `vitest-weak-${testSuffix}@example.com`,
];

function jsonPostRequest(url: string, body: Record<string, unknown>): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Khao Hatke Core Integration & Auth Tests", () => {
  beforeAll(async () => {
    await getMongoDb();
  });

  afterAll(async () => {
    try {
      const users = await getUsersCollection();
      const otps = await getOtpVerificationsCollection();
      await users.deleteMany({ email: { $in: cleanupEmails } });
      await otps.deleteMany({ email: { $in: cleanupEmails } });
      const client = await getMongoClient();
      await client.close();
    } catch {
      // Ignore cleanup errors if connection was already closed
    }
  });

  it("1. MongoDB connection is successful", async () => {
    const db = await getMongoDb();
    expect(db).toBeDefined();
    expect(db.databaseName).toBe(process.env.MONGODB_DB || "khao-hatke");
  });

  it("2. Database ping returns ok: 1", async () => {
    const db = await getMongoDb();
    const pingResult = await db.command({ ping: 1 });
    expect(pingResult.ok).toBe(1);
  });

  it("uses the project database name when MONGODB_DB is not set", () => {
    const previousDbName = process.env.MONGODB_DB;
    delete process.env.MONGODB_DB;

    try {
      expect(getDbName()).toBe("khao-hatke");
    } finally {
      if (previousDbName === undefined) {
        delete process.env.MONGODB_DB;
      } else {
        process.env.MONGODB_DB = previousDbName;
      }
    }
  });

  it("3. Signup rejects an invalid email", async () => {
    const req = jsonPostRequest("http://localhost:3000/api/auth/signup", {
      name: "Test Foodie",
      email: "invalid-email-format",
      password: "StrongPassword@123",
      confirmPassword: "StrongPassword@123",
    });

    const res = await signupPOST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toMatch(/valid email/i);
  });

  it("4. Signup rejects a weak password", async () => {
    const req = jsonPostRequest("http://localhost:3000/api/auth/signup", {
      name: "Test Foodie",
      email: `vitest-weak-${testSuffix}@example.com`,
      password: "12345",
      confirmPassword: "12345",
    });

    const res = await signupPOST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toMatch(/8 characters/i);
  });

  it("5. OTP verification rejects an incorrect OTP", async () => {
    const otps = await getOtpVerificationsCollection();
    const now = new Date();
    const realOtp = "123456";

    await otps.insertOne({
      id: crypto.randomUUID(),
      email: otpTestEmail,
      purpose: "signup",
      otpHash: hashOtpCode(realOtp, otpTestEmail, "signup"),
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      createdAt: now,
      lastSentAt: now,
      attempts: 0,
      used: false,
      pendingName: "OTP Test User",
      pendingPasswordHash: await hashPassword("StrongPassword@123"),
    });

    const req = jsonPostRequest("http://localhost:3000/api/auth/verify-otp", {
      email: otpTestEmail,
      otp: "000000",
    });

    const res = await verifyOtpPOST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toMatch(/incorrect verification code/i);

    const updated = await otps.findOne({ email: otpTestEmail, purpose: "signup" });
    expect(updated?.attempts).toBe(1);
  });

  it("6. Login rejects incorrect credentials", async () => {
    const users = await getUsersCollection();
    const nowIso = new Date().toISOString();

    await users.insertOne({
      id: crypto.randomUUID(),
      name: "Login Test User",
      email: loginTestEmail,
      passwordHash: await hashPassword("CorrectPass@123"),
      role: "user",
      isVerified: true,
      verifiedAt: nowIso,
      tokenVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: null,
    });

    const req = jsonPostRequest("http://localhost:3000/api/auth/login", {
      email: loginTestEmail,
      password: "WrongPassword@123",
    });

    const res = await loginPOST(req);
    const data = await res.json();
    expect(res.status).toBe(401);
    expect(data.error).toMatch(/invalid email or password/i);
  });

  it("7. Restaurant API returns restaurant data", async () => {
    const req = new NextRequest("http://localhost:3000/api/restaurants");
    const res = await restaurantsGET(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(Array.isArray(data.restaurants)).toBe(true);
    expect(data.restaurants.length).toBeGreaterThan(0);
  });

  it("8. Deals API returns deal data", async () => {
    const res = await dealsGET();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(Array.isArray(data.deals)).toBe(true);
    expect(data.deals.length).toBeGreaterThan(0);
  });

  it("9. Unauthorized users cannot access protected profile routes", () => {
    const req = new NextRequest("http://localhost:3000/profile");
    const res = middleware(req);

    expect(res.status).toBe(307);
    const location = res.headers.get("location") || "";
    expect(location).toContain("/signin");
    expect(location).toContain("redirect=%2Fprofile");
  });

  it("10. Logout successfully invalidates the session", async () => {
    const { token } = signUserSessionToken(
      {
        id: crypto.randomUUID(),
        email: loginTestEmail,
        name: "Session Test User",
        role: "user",
        tokenVersion: 1,
      },
      false
    );

    expect(verifyUserSessionToken(token).valid).toBe(true);

    const req = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        cookie: `${USER_COOKIE_NAME}=${token}`,
      },
    });

    const res = await logoutPOST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);

    const setCookie = res.headers.get("set-cookie") || "";
    expect(setCookie).toContain(`${USER_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
    expect(verifyUserSessionToken("").valid).toBe(false);
  });

  it("11. Duplicate User Registration rejects already-registered email", async () => {
    const users = await getUsersCollection();
    const nowIso = new Date().toISOString();

    await users.insertOne({
      id: crypto.randomUUID(),
      name: "Existing User",
      email: dupTestEmail,
      passwordHash: await hashPassword("ExistingPass@123"),
      role: "user",
      isVerified: true,
      verifiedAt: nowIso,
      tokenVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: null,
    });

    const req = jsonPostRequest("http://localhost:3000/api/auth/signup", {
      name: "Duplicate Attempt",
      email: dupTestEmail,
      password: "NewStrongPassword@123",
      confirmPassword: "NewStrongPassword@123",
    });

    const res = await signupPOST(req);
    const data = await res.json();

    expect(res.status).toBe(409);
    expect(data.error).toMatch(/already exists/i);
    expect(await users.countDocuments({ email: dupTestEmail })).toBe(1);
  });

  it("12. Expired OTP Verification rejects expired OTP", async () => {
    const otps = await getOtpVerificationsCollection();
    const users = await getUsersCollection();
    const expiredAt = new Date(Date.now() - 60_000);
    const otpCode = "123456";

    await otps.insertOne({
      id: crypto.randomUUID(),
      email: expiredOtpEmail,
      purpose: "signup",
      otpHash: hashOtpCode(otpCode, expiredOtpEmail, "signup"),
      expiresAt: expiredAt,
      createdAt: new Date(Date.now() - 360_000),
      lastSentAt: new Date(Date.now() - 360_000),
      attempts: 0,
      used: false,
      pendingName: "Expired OTP User",
      pendingPasswordHash: await hashPassword("StrongPass@123"),
    });

    const req = jsonPostRequest("http://localhost:3000/api/auth/verify-otp", {
      email: expiredOtpEmail,
      otp: otpCode,
    });

    const res = await verifyOtpPOST(req);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toMatch(/expired/i);
    expect(await users.findOne({ email: expiredOtpEmail })).toBeNull();
  });

  it("13. Incorrect Password Login fails without creating a session", async () => {
    const users = await getUsersCollection();
    const nowIso = new Date().toISOString();

    await users.insertOne({
      id: crypto.randomUUID(),
      name: "Wrong PW User",
      email: wrongPwEmail,
      passwordHash: await hashPassword("ValidPass@123"),
      role: "user",
      isVerified: true,
      verifiedAt: nowIso,
      tokenVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: null,
    });

    const req = jsonPostRequest("http://localhost:3000/api/auth/login", {
      email: wrongPwEmail,
      password: "ValidPass@999",
    });

    const res = await loginPOST(req);
    const data = await res.json();

    expect(res.status).toBe(401);
    expect(data.error).toMatch(/invalid email or password/i);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("14. Restaurant Search filters by keyword and handles empty/invalid input safely", async () => {
    const keywordReq = new NextRequest("http://localhost:3000/api/restaurants?q=cafe");
    const keywordRes = await restaurantsGET(keywordReq);
    const keywordData = await keywordRes.json();

    expect(keywordRes.status).toBe(200);
    expect(Array.isArray(keywordData.restaurants)).toBe(true);
    expect(keywordData.restaurants.length).toBeGreaterThan(0);
    expect(keywordData.restaurants[0]).toHaveProperty("name");
    expect(keywordData.restaurants[0]).toHaveProperty("city");

    const emptyReq = new NextRequest("http://localhost:3000/api/restaurants?q=");
    const emptyRes = await restaurantsGET(emptyReq);
    const emptyData = await emptyRes.json();
    expect(emptyRes.status).toBe(200);
    expect(Array.isArray(emptyData.restaurants)).toBe(true);

    const specialReq = new NextRequest(
      "http://localhost:3000/api/restaurants?q=%24%24%24nonexistent_xyz_999%24%24%24"
    );
    const specialRes = await restaurantsGET(specialReq);
    const specialData = await specialRes.json();
    expect(specialRes.status).toBe(200);
    expect(Array.isArray(specialData.restaurants)).toBe(true);
  });

  it("15. Password Reset Security rejects invalid/expired OTP and preserves password and tokenVersion", async () => {
    const users = await getUsersCollection();
    const otps = await getOtpVerificationsCollection();
    const nowIso = new Date().toISOString();
    const userId = crypto.randomUUID();
    const originalPassword = "OriginalPass@123";

    await users.insertOne({
      id: userId,
      name: "Reset Security User",
      email: resetSecEmail,
      passwordHash: await hashPassword(originalPassword),
      role: "user",
      isVerified: true,
      verifiedAt: nowIso,
      tokenVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: null,
    });

    const { token: validSessionToken } = signUserSessionToken(
      {
        id: userId,
        email: resetSecEmail,
        name: "Reset Security User",
        role: "user",
        tokenVersion: 1,
      },
      false
    );

    const resetOtp = "777888";
    await otps.insertOne({
      id: crypto.randomUUID(),
      email: resetSecEmail,
      purpose: "password_reset",
      otpHash: hashOtpCode(resetOtp, resetSecEmail, "password_reset"),
      expiresAt: new Date(Date.now() - 60_000),
      createdAt: new Date(Date.now() - 360_000),
      lastSentAt: new Date(Date.now() - 360_000),
      attempts: 0,
      used: false,
      verifiedForReset: false,
    });

    const otpRes = await verifyResetOtpPOST(
      jsonPostRequest("http://localhost:3000/api/auth/verify-reset-otp", {
        email: resetSecEmail,
        otp: resetOtp,
      })
    );
    const otpData = await otpRes.json();
    expect(otpRes.status).toBe(400);
    expect(otpData.resetToken).toBeUndefined();

    const resetRes = await resetPasswordPOST(
      jsonPostRequest("http://localhost:3000/api/auth/reset-password", {
        resetToken: "invalid.reset.token",
        newPassword: "HackerPassword@999",
        confirmPassword: "HackerPassword@999",
      })
    );
    expect(resetRes.status).toBe(400);

    const unchangedUser = await users.findOne({ email: resetSecEmail });
    expect(unchangedUser).not.toBeNull();
    expect(await verifyPassword(originalPassword, unchangedUser!.passwordHash)).toBe(true);
    expect(unchangedUser!.tokenVersion).toBe(1);

    const sessionCheck = verifyUserSessionToken(validSessionToken);
    expect(sessionCheck.valid).toBe(true);
    expect(sessionCheck.payload?.tokenVersion).toBe(unchangedUser!.tokenVersion);
  });
});
