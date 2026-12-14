import { NextRequest, NextResponse } from "next/server";
import { getOtpVerificationsCollection, getUsersCollection, withTimeout } from "@/lib/mongodb";
import { sendWelcomeEmail } from "@/lib/email";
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
    const ipLimit = checkAuthRateLimit("verify-login-otp-ip", ip, 15, 15 * 60 * 1000);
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

    const otps = await withTimeout(getOtpVerificationsCollection(), 4000);
    const record = await otps.findOne(
      { email, purpose: "login", used: false },
      { sort: { createdAt: -1 } }
    );

    if (!record) {
      return NextResponse.json(
        { error: "No active sign-in code found. Please sign in again." },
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

    const isMatch = verifyOtpHash(otp, email, "login", record.otpHash);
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
            ? "Too many incorrect attempts. Please request a new sign-in code."
            : `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
        },
        { status: 400 }
      );
    }

    const users = await withTimeout(getUsersCollection(), 4000);
    const user = await users.findOne({ email, isVerified: true });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    await Promise.all([
      otps.updateOne({ id: record.id }, { $set: { used: true } }),
      users.updateOne({ id: user.id }, { $set: { lastLoginAt: nowIso, updatedAt: nowIso } }),
    ]);

    // Send welcome email after successful sign-in OTP verification
    await sendWelcomeEmail({ to: user.email, name: user.name }).catch((mailErr) => {
      console.warn("[POST /api/auth/verify-login-otp] Welcome email failed:", (mailErr as Error).message);
    });

    const updatedUser = { ...user, lastLoginAt: nowIso };
    const { token, maxAgeSeconds } = signUserSessionToken(
      updatedUser,
      Boolean(record.pendingRememberMe)
    );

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
    console.error("[POST /api/auth/verify-login-otp] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
