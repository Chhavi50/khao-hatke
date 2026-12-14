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
  resetAuthRateLimit,
  verifyPassword,
} from "@/lib/user-auth";
import { ensureEmailReady, ensureMongoReady, parseJsonBody } from "@/lib/auth-http";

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

    const users = await withTimeout(getUsersCollection(), 10000);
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

    const emailErr = ensureEmailReady();
    if (emailErr) return emailErr;

    const otps = await withTimeout(getOtpVerificationsCollection(), 10000);
    const latestOtp = await otps.findOne(
      { email, purpose: "login", used: false },
      { sort: { createdAt: -1 } }
    );

    const now = new Date();
    if (latestOtp && now.getTime() - latestOtp.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now.getTime() - latestOtp.lastSentAt.getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSeconds}s before requesting another sign-in code.` },
        { status: 429 }
      );
    }

    const otp = generateOtpCode();
    const otpHash = hashOtpCode(otp, email, "login");
    const otpId = crypto.randomUUID();

    await otps.updateMany({ email, purpose: "login", used: false }, { $set: { used: true } });

    await otps.insertOne({
      id: otpId,
      email,
      purpose: "login",
      otpHash,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      createdAt: now,
      lastSentAt: now,
      attempts: 0,
      used: false,
      pendingRememberMe: rememberMe,
    });

    try {
      await sendOtpEmail({
        to: email,
        name: user.name,
        otp,
        purpose: "login",
      });
    } catch (mailError) {
      await otps.deleteOne({ id: otpId }).catch(() => {});
      console.error("[POST /api/auth/login] Gmail SMTP error:", (mailError as Error).message);
      return NextResponse.json(
        { error: "Failed to send sign-in OTP email. Please check Gmail SMTP configuration." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        requiresOtp: true,
        email,
        cooldownSeconds: 60,
        expiresInSeconds: 300,
        message: "Verification code sent to your email.",
      },
      { status: 200 }
    );
  } catch (error) {
    const msg = (error as Error).message || "";
    console.error("[POST /api/auth/login] Error:", msg);
    if (msg.includes("AUTH_SECRET")) {
      return NextResponse.json(
        { error: "Server AUTH_SECRET is not configured in environment variables." },
        { status: 503 }
      );
    }
    if (msg.includes("MongoDB") || msg.includes("timed out")) {
      return NextResponse.json(
        { error: "Database connection failed. Check MONGODB_URI and Atlas Network Access (0.0.0.0/0)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
