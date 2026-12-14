import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getOtpVerificationsCollection,
  getUsersCollection,
  MONGODB_COLLECTION_TIMEOUT_MS,
  withTimeout,
} from "@/lib/mongodb";
import { sendOtpEmail } from "@/lib/email";
import {
  checkAuthRateLimit,
  generateOtpCode,
  getClientIp,
  hashOtpCode,
  isValidEmail,
  normalizeEmail,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
} from "@/lib/user-auth";
import { ensureEmailReady, ensureMongoReady, parseJsonBody } from "@/lib/auth-http";

export const dynamic = "force-dynamic";

const GENERIC_MESSAGE =
  "If an account exists with this email, a 6-digit password reset code has been sent.";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<{ email?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const mongoErr = ensureMongoReady();
    if (mongoErr) return mongoErr;

    const emailErr = ensureEmailReady();
    if (emailErr) return emailErr;

    const ip = getClientIp(request);
    const ipLimit = checkAuthRateLimit("forgot-ip", ip, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Try again in ${ipLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const email = normalizeEmail(typeof parsed.data.email === "string" ? parsed.data.email : "");
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const emailLimit = checkAuthRateLimit("otp-email", email, 5, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: `Too many verification requests. Try again in ${emailLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const otps = await withTimeout(getOtpVerificationsCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const latestOtp = await otps.findOne(
      { email, purpose: "password_reset" },
      { sort: { createdAt: -1 } }
    );

    const now = new Date();
    if (latestOtp && now.getTime() - latestOtp.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now.getTime() - latestOtp.lastSentAt.getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSeconds}s before requesting another reset code.` },
        { status: 429 }
      );
    }

    const users = await withTimeout(getUsersCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const user = await users.findOne({ email, isVerified: true });

    if (user) {
      const otp = generateOtpCode();
      const otpHash = hashOtpCode(otp, email, "password_reset");

      await otps.updateMany(
        { email, purpose: "password_reset", used: false },
        { $set: { used: true } }
      );

      const otpId = crypto.randomUUID();
      await otps.insertOne({
        id: otpId,
        email,
        purpose: "password_reset",
        otpHash,
        expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
        createdAt: now,
        lastSentAt: now,
        attempts: 0,
        used: false,
        verifiedForReset: false,
      });

      try {
        await sendOtpEmail({
          to: email,
          name: user.name,
          otp,
          purpose: "password_reset",
        });
      } catch (mailError) {
        await otps.deleteOne({ id: otpId }).catch(() => {});
        throw mailError;
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: GENERIC_MESSAGE,
        cooldownSeconds: 60,
        expiresInSeconds: 300,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[POST /api/auth/forgot-password] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to process password reset request. Please try again." },
      { status: 500 }
    );
  }
}
