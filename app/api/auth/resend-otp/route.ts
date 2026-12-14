import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOtpVerificationsCollection, getUsersCollection, withTimeout } from "@/lib/mongodb";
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
import type { OtpPurpose } from "@/types/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<{
      email?: string;
      purpose?: OtpPurpose;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const mongoErr = ensureMongoReady();
    if (mongoErr) return mongoErr;

    const emailErr = ensureEmailReady();
    if (emailErr) return emailErr;

    const ip = getClientIp(request);
    const ipLimit = checkAuthRateLimit("resend-otp-ip", ip, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Try again in ${ipLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const email = normalizeEmail(typeof parsed.data.email === "string" ? parsed.data.email : "");
    const purpose: OtpPurpose =
      parsed.data.purpose === "password_reset"
        ? "password_reset"
        : parsed.data.purpose === "login"
          ? "login"
          : "signup";

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
    }

    const emailLimit = checkAuthRateLimit("otp-email", email, 6, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: `Too many verification requests. Try again in ${emailLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const otps = await withTimeout(getOtpVerificationsCollection(), 4000);
    const latest = await otps.findOne({ email, purpose }, { sort: { createdAt: -1 } });

    const now = new Date();
    if (latest && now.getTime() - latest.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now.getTime() - latest.lastSentAt.getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSeconds}s before resending the code.` },
        { status: 429 }
      );
    }

    if (purpose === "signup") {
      if (!latest?.pendingName || !latest?.pendingPasswordHash) {
        return NextResponse.json(
          { error: "No pending registration found for this email. Please sign up again." },
          { status: 400 }
        );
      }

      const otp = generateOtpCode();
      const otpHash = hashOtpCode(otp, email, "signup");
      await otps.updateMany({ email, purpose: "signup", used: false }, { $set: { used: true } });

      await otps.insertOne({
        id: crypto.randomUUID(),
        email,
        purpose: "signup",
        otpHash,
        expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
        createdAt: now,
        lastSentAt: now,
        attempts: 0,
        used: false,
        pendingName: latest.pendingName,
        pendingPasswordHash: latest.pendingPasswordHash,
      });

      await sendOtpEmail({ to: email, name: latest.pendingName, otp, purpose: "signup" });

      return NextResponse.json({
        success: true,
        message: "A new verification code has been sent.",
        cooldownSeconds: 60,
      });
    }

    if (purpose === "login") {
      const users = await withTimeout(getUsersCollection(), 4000);
      const user = await users.findOne({ email, isVerified: true });
      if (!user || !latest) {
        return NextResponse.json(
          { error: "No pending sign-in found. Please sign in again." },
          { status: 400 }
        );
      }

      const otp = generateOtpCode();
      const otpHash = hashOtpCode(otp, email, "login");
      await otps.updateMany({ email, purpose: "login", used: false }, { $set: { used: true } });

      await otps.insertOne({
        id: crypto.randomUUID(),
        email,
        purpose: "login",
        otpHash,
        expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
        createdAt: now,
        lastSentAt: now,
        attempts: 0,
        used: false,
        pendingRememberMe: latest.pendingRememberMe,
      });

      await sendOtpEmail({ to: email, name: user.name, otp, purpose: "login" });

      return NextResponse.json({
        success: true,
        message: "A new sign-in code has been sent.",
        cooldownSeconds: 60,
      });
    }

    // password_reset: generic response to avoid email enumeration
    const users = await withTimeout(getUsersCollection(), 4000);
    const user = await users.findOne({ email, isVerified: true });

    if (user) {
      const otp = generateOtpCode();
      const otpHash = hashOtpCode(otp, email, "password_reset");
      await otps.updateMany(
        { email, purpose: "password_reset", used: false },
        { $set: { used: true } }
      );

      await otps.insertOne({
        id: crypto.randomUUID(),
        email,
        purpose: "password_reset",
        otpHash,
        expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
        createdAt: now,
        lastSentAt: now,
        attempts: 0,
        used: false,
      });

      await sendOtpEmail({ to: email, name: user.name, otp, purpose: "password_reset" });
    }

    return NextResponse.json({
      success: true,
      message: "If an account exists with this email, a new verification code has been sent.",
      cooldownSeconds: 60,
    });
  } catch (error) {
    console.error("[POST /api/auth/resend-otp] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to resend verification code. Please try again." },
      { status: 500 }
    );
  }
}
