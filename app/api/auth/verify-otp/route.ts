import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getOtpVerificationsCollection,
  getUsersCollection,
  MONGODB_COLLECTION_TIMEOUT_MS,
  withTimeout,
} from "@/lib/mongodb";
import {
  checkAuthRateLimit,
  getClientIp,
  isValidEmail,
  normalizeEmail,
  OTP_MAX_ATTEMPTS,
  setUserSessionCookie,
  signUserSessionToken,
  toPublicUser,
  verifyOtpHash,
} from "@/lib/user-auth";
import { ensureMongoReady, parseJsonBody } from "@/lib/auth-http";
import type { UserDocument } from "@/types/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<{
      email?: string;
      otp?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const mongoErr = ensureMongoReady();
    if (mongoErr) return mongoErr;

    const ip = getClientIp(request);
    const ipLimit = checkAuthRateLimit("verify-otp-ip", ip, 15, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Too many verification attempts. Try again in ${ipLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const email = normalizeEmail(typeof parsed.data.email === "string" ? parsed.data.email : "");
    const otp = typeof parsed.data.otp === "string" ? parsed.data.otp.trim() : "";

    if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please provide a valid email and 6-digit verification code." },
        { status: 400 }
      );
    }

    const otps = await withTimeout(getOtpVerificationsCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const record = await otps.findOne(
      { email, purpose: "signup", used: false },
      { sort: { createdAt: -1 } }
    );

    if (!record) {
      return NextResponse.json(
        { error: "No active verification code found. Please request a new code." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await otps.updateOne({ id: record.id }, { $set: { used: true } });
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await otps.updateOne({ id: record.id }, { $set: { used: true } });
      return NextResponse.json(
        { error: "Maximum verification attempts exceeded. Please request a new code." },
        { status: 429 }
      );
    }

    const isMatch = verifyOtpHash(otp, email, "signup", record.otpHash);
    if (!isMatch) {
      const nextAttempts = record.attempts + 1;
      const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
      await otps.updateOne(
        { id: record.id },
        { $set: { attempts: nextAttempts, ...(exhausted ? { used: true } : {}) } }
      );
      const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
      return NextResponse.json(
        {
          error: exhausted
            ? "Too many incorrect attempts. Please request a new verification code."
            : `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
        },
        { status: 400 }
      );
    }

    if (!record.pendingName || !record.pendingPasswordHash) {
      return NextResponse.json(
        { error: "Signup session is incomplete. Please register again." },
        { status: 400 }
      );
    }

    const users = await withTimeout(getUsersCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const existing = await users.findOne({ email });
    if (existing) {
      await otps.updateOne({ id: record.id }, { $set: { used: true } });
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const newUser: UserDocument = {
      id: crypto.randomUUID(),
      name: record.pendingName,
      email,
      passwordHash: record.pendingPasswordHash,
      role: "user",
      isVerified: true,
      verifiedAt: nowIso,
      tokenVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    };

    await users.insertOne(newUser);
    await otps.updateOne({ id: record.id }, { $set: { used: true } });

    const { token, maxAgeSeconds } = signUserSessionToken(newUser, false);
    const response = NextResponse.json(
      {
        success: true,
        message: "Email verified and account activated.",
        user: toPublicUser(newUser),
      },
      { status: 201 }
    );
    setUserSessionCookie(response, token, maxAgeSeconds);
    return response;
  } catch (error) {
    console.error("[POST /api/auth/verify-otp] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
