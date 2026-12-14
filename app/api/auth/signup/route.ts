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
  hashPassword,
  isValidEmail,
  normalizeEmail,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
  validateFullName,
  validatePasswordStrength,
} from "@/lib/user-auth";
import { ensureEmailReady, ensureMongoReady, parseJsonBody } from "@/lib/auth-http";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<{
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const mongoErr = ensureMongoReady();
    if (mongoErr) return mongoErr;

    const emailErr = ensureEmailReady();
    if (emailErr) return emailErr;

    const ip = getClientIp(request);
    const ipLimit = checkAuthRateLimit("signup-ip", ip, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Too many signup attempts. Try again in ${ipLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const rawName = typeof parsed.data.name === "string" ? parsed.data.name : "";
    const rawEmail = typeof parsed.data.email === "string" ? parsed.data.email : "";
    const password = typeof parsed.data.password === "string" ? parsed.data.password : "";
    const confirmPassword =
      typeof parsed.data.confirmPassword === "string" ? parsed.data.confirmPassword : "";

    const nameError = validateFullName(rawName);
    if (nameError) {
      return NextResponse.json({ error: nameError }, { status: 400 });
    }

    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    if (password !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }

    const emailLimit = checkAuthRateLimit("otp-email", email, 5, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: `Too many verification requests. Try again in ${emailLimit.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const users = await withTimeout(getUsersCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const otps = await withTimeout(getOtpVerificationsCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const latestOtp = await otps.findOne(
      { email, purpose: "signup", used: false },
      { sort: { createdAt: -1 } }
    );

    const now = new Date();
    if (latestOtp && now.getTime() - latestOtp.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now.getTime() - latestOtp.lastSentAt.getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSeconds}s before requesting another verification code.` },
        { status: 429 }
      );
    }

    const otp = generateOtpCode();
    const otpHash = hashOtpCode(otp, email, "signup");
    const pendingPasswordHash = await hashPassword(password);
    const trimmedName = rawName.trim();

    // Invalidate previous unused signup OTPs for this email
    await otps.updateMany({ email, purpose: "signup", used: false }, { $set: { used: true } });

    const otpId = crypto.randomUUID();
    await otps.insertOne({
      id: otpId,
      email,
      purpose: "signup",
      otpHash,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      createdAt: now,
      lastSentAt: now,
      attempts: 0,
      used: false,
      pendingName: trimmedName,
      pendingPasswordHash,
    });

    try {
      await sendOtpEmail({
        to: email,
        name: trimmedName,
        otp,
        purpose: "signup",
      });
    } catch (mailError) {
      await otps.deleteOne({ id: otpId }).catch(() => {});
      throw mailError;
    }

    return NextResponse.json(
      {
        success: true,
        message: "Verification code sent to your email.",
        email,
        cooldownSeconds: 60,
        expiresInSeconds: 300,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[POST /api/auth/signup] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to process signup right now. Please try again." },
      { status: 500 }
    );
  }
}
