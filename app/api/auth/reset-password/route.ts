import { NextRequest, NextResponse } from "next/server";
import {
  getOtpVerificationsCollection,
  getUsersCollection,
  MONGODB_COLLECTION_TIMEOUT_MS,
  withTimeout,
} from "@/lib/mongodb";
import {
  clearUserSessionCookie,
  hashPassword,
  validatePasswordStrength,
  verifyResetToken,
} from "@/lib/user-auth";
import { ensureMongoReady, parseJsonBody } from "@/lib/auth-http";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<{
      resetToken?: string;
      newPassword?: string;
      confirmPassword?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const mongoErr = ensureMongoReady();
    if (mongoErr) return mongoErr;

    const resetToken = typeof parsed.data.resetToken === "string" ? parsed.data.resetToken : "";
    const newPassword = typeof parsed.data.newPassword === "string" ? parsed.data.newPassword : "";
    const confirmPassword =
      typeof parsed.data.confirmPassword === "string" ? parsed.data.confirmPassword : "";

    const tokenCheck = verifyResetToken(resetToken);
    if (!tokenCheck.valid || !tokenCheck.email || !tokenCheck.otpId) {
      return NextResponse.json(
        { error: "Password reset session is invalid or expired. Please start over." },
        { status: 400 }
      );
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }

    const otps = await withTimeout(getOtpVerificationsCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const otpRecord = await otps.findOne({
      id: tokenCheck.otpId,
      email: tokenCheck.email,
      purpose: "password_reset",
      used: false,
      verifiedForReset: true,
    });

    if (!otpRecord || otpRecord.expiresAt.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Reset session has expired or was already used. Please start over." },
        { status: 400 }
      );
    }

    const users = await withTimeout(getUsersCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const newPasswordHash = await hashPassword(newPassword);
    const nowIso = new Date().toISOString();

    const updateResult = await users.updateOne(
      { email: tokenCheck.email, isVerified: true },
      {
        $set: { passwordHash: newPasswordHash, updatedAt: nowIso },
        $inc: { tokenVersion: 1 },
      }
    );

    if (updateResult.matchedCount === 0) {
      return NextResponse.json(
        { error: "Account not found." },
        { status: 404 }
      );
    }

    // Invalidate this OTP and any other active password_reset OTPs for this email
    await otps.updateMany(
      { email: tokenCheck.email, purpose: "password_reset", used: false },
      { $set: { used: true } }
    );

    const response = NextResponse.json(
      {
        success: true,
        message: "Password updated successfully. Please sign in with your new password.",
      },
      { status: 200 }
    );
    clearUserSessionCookie(response);
    return response;
  } catch (error) {
    console.error("[POST /api/auth/reset-password] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to reset password right now. Please try again." },
      { status: 500 }
    );
  }
}
