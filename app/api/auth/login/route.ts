import { NextRequest, NextResponse } from "next/server";
import { getUsersCollection, MONGODB_COLLECTION_TIMEOUT_MS, withTimeout } from "@/lib/mongodb";
import {
  checkAuthRateLimit,
  getClientIp,
  isValidEmail,
  normalizeEmail,
  resetAuthRateLimit,
  setUserSessionCookie,
  signUserSessionToken,
  toPublicUser,
  verifyPassword,
} from "@/lib/user-auth";
import { ensureMongoReady, parseJsonBody } from "@/lib/auth-http";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<{
      email?: string;
      password?: string;
      rememberMe?: boolean;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const mongoErr = ensureMongoReady();
    if (mongoErr) return mongoErr;

    const ip = getClientIp(request);
    const ipLimit = checkAuthRateLimit("login-ip", ip, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Try again in ${ipLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const email = normalizeEmail(typeof parsed.data.email === "string" ? parsed.data.email : "");
    const password = typeof parsed.data.password === "string" ? parsed.data.password : "";
    const rememberMe = Boolean(parsed.data.rememberMe);

    if (!isValidEmail(email) || !password) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const emailLimit = checkAuthRateLimit("login-email", email, 7, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: `Too many failed attempts for this account. Try again in ${emailLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const users = await withTimeout(getUsersCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const user = await users.findOne({ email });

    if (!user || !user.isVerified) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordValid = await verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    resetAuthRateLimit("login-email", email);

    const nowIso = new Date().toISOString();
    await users.updateOne(
      { id: user.id },
      { $set: { lastLoginAt: nowIso, updatedAt: nowIso } }
    );

    const updatedUser = { ...user, lastLoginAt: nowIso };
    const { token, maxAgeSeconds } = signUserSessionToken(updatedUser, rememberMe);

    const response = NextResponse.json(
      {
        success: true,
        user: toPublicUser(updatedUser),
      },
      { status: 200 }
    );
    setUserSessionCookie(response, token, maxAgeSeconds);
    return response;
  } catch (error) {
    console.error("[POST /api/auth/login] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
