import { NextRequest, NextResponse } from "next/server";
import {
  getOtpVerificationsCollection,
  MONGODB_COLLECTION_TIMEOUT_MS,
  withTimeout,
} from "@/lib/mongodb";
import {
  checkAuthRateLimit,
  getClientIp,
  isValidEmail,
  normalizeEmail,
  OTP_MAX_ATTEMPTS,
  signResetToken,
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
    const ipLimit = checkAuthRateLimit("verify-reset-ip", ip, 15, 15 * 60 * 1000);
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
      { email, purpose: "password_reset", used: false },
      { sort: { createdAt: -1 } }
    );

    if (!record) {
      return NextResponse.json(
        { error: "Invalid or expired reset code. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await otps.updateOne({ id: record.id }, { $set: { used: true } });
      return NextResponse.json(
        { error: "Reset code has expired. Please request a new one." },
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

    const isMatch = verifyOtpHash(otp, email, "password_reset", record.otpHash);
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
            ? "Too many incorrect attempts. Please request a new reset code."
            : `Incorrect reset code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
        },
        { status: 400 }
      );
    }

    await otps.updateOne({ id: record.id }, { $set: { verifiedForReset: true } });
    const resetToken = signResetToken(email, record.id);

    return NextResponse.json(
      {
        success: true,
        message: "Code verified. You can now set a new password.",
        resetToken,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[POST /api/auth/verify-reset-otp] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to verify reset code. Please try again." },
      { status: 500 }
    );
  }
}
