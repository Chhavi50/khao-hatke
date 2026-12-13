import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  getUsersCollection,
  isMongoConfigured,
  MONGODB_COLLECTION_TIMEOUT_MS,
  withTimeout,
} from "@/lib/mongodb";
import type { OtpPurpose, PublicUser, UserDocument, UserRole } from "@/types/auth";

if (typeof window !== "undefined") {
  throw new Error("lib/user-auth.ts must only be used on the server.");
}

export const USER_COOKIE_NAME = "khao_user_session";
export const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const OTP_MAX_ATTEMPTS = 5;

const SESSION_SHORT_SECONDS = 60 * 60 * 24; // 24 hours
const SESSION_REMEMBER_SECONDS = 60 * 60 * 24 * 30; // 30 days
const RESET_TOKEN_MS = 10 * 60 * 1000; // 10 minutes
const BCRYPT_ROUNDS = 12;

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const rateLimitGlobal = global as typeof globalThis & {
  _userAuthRateLimits?: Map<string, RateLimitRecord>;
};

function getRateLimitMap(): Map<string, RateLimitRecord> {
  if (!rateLimitGlobal._userAuthRateLimits) {
    rateLimitGlobal._userAuthRateLimits = new Map();
  }
  return rateLimitGlobal._userAuthRateLimits;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export function checkAuthRateLimit(
  bucket: string,
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const map = getRateLimitMap();
  const mapKey = `${bucket}:${key}`;
  const existing = map.get(mapKey);

  if (!existing || existing.resetAt <= now) {
    map.set(mapKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (existing.count >= maxAttempts) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  existing.count += 1;
  return { allowed: true };
}

export function resetAuthRateLimit(bucket: string, key: string): void {
  getRateLimitMap().delete(`${bucket}:${key}`);
}

/**
 * Verifies Origin/Referer on mutating requests when present to mitigate CSRF.
 */
export function verifyCsrfOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser clients (curl/tests) omit Origin

  const host = request.headers.get("host");
  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function getUserAuthSecret(): string {
  const secret = process.env.USER_AUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 16 || secret.startsWith("replace-with-")) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET (or USER_AUTH_SECRET) must be defined with at least 16 characters in production.");
    }
    return "dev_khao_hatke_user_fallback_secret_32chars";
  }
  return secret;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return "Full name must be at least 2 characters.";
  }
  if (trimmed.length > 80) {
    return "Full name must be 80 characters or fewer.";
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(otp: string, email: string, purpose: OtpPurpose): string {
  const secret = getUserAuthSecret();
  return crypto
    .createHmac("sha256", secret)
    .update(`${purpose}:${normalizeEmail(email)}:${otp.trim()}`)
    .digest("hex");
}

export function verifyOtpHash(
  otp: string,
  email: string,
  purpose: OtpPurpose,
  expectedHash: string
): boolean {
  const actualHash = hashOtpCode(otp, email, purpose);
  const a = Buffer.from(actualHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  tokenVersion: number;
  exp: number;
}

export function signUserSessionToken(
  user: Pick<UserDocument, "id" | "email" | "name" | "role" | "tokenVersion">,
  rememberMe = false
): { token: string; maxAgeSeconds: number } {
  const maxAgeSeconds = rememberMe ? SESSION_REMEMBER_SECONDS : SESSION_SHORT_SECONDS;
  const payload: SessionPayload = {
    userId: user.id,
    email: normalizeEmail(user.email),
    name: user.name,
    role: user.role,
    tokenVersion: user.tokenVersion,
    exp: Date.now() + maxAgeSeconds * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getUserAuthSecret())
    .update(body)
    .digest("base64url");
  return { token: `${body}.${signature}`, maxAgeSeconds };
}

export function verifyUserSessionToken(
  token: string | null | undefined
): { valid: boolean; payload?: SessionPayload } {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [body, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getUserAuthSecret())
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.userId || !payload.email || !payload.exp || Date.now() > payload.exp) {
      return { valid: false };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false };
  }
}

export function signResetToken(email: string, otpId: string): string {
  const payload = {
    email: normalizeEmail(email),
    otpId,
    purpose: "password_reset",
    exp: Date.now() + RESET_TOKEN_MS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getUserAuthSecret())
    .update(`reset:${body}`)
    .digest("base64url");
  return `${body}.${signature}`;
}

export function verifyResetToken(
  token: string | null | undefined
): { valid: boolean; email?: string; otpId?: string } {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [body, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getUserAuthSecret())
    .update(`reset:${body}`)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      email?: string;
      otpId?: string;
      purpose?: string;
      exp?: number;
    };
    if (
      payload.purpose !== "password_reset" ||
      !payload.email ||
      !payload.otpId ||
      !payload.exp ||
      Date.now() > payload.exp
    ) {
      return { valid: false };
    }
    return { valid: true, email: payload.email, otpId: payload.otpId };
  } catch {
    return { valid: false };
  }
}

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

export function setUserSessionCookie(
  response: NextResponse,
  token: string,
  maxAgeSeconds: number
): void {
  response.cookies.set(USER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearUserSessionCookie(response: NextResponse): void {
  response.cookies.set(USER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Resolves the currently authenticated user from the HttpOnly session cookie.
 * When MongoDB is configured, also verifies tokenVersion so password resets invalidate old sessions.
 */
export async function getAuthenticatedUser(request?: NextRequest): Promise<PublicUser | null> {
  const token = request
    ? request.cookies.get(USER_COOKIE_NAME)?.value
    : cookies().get(USER_COOKIE_NAME)?.value;

  const verified = verifyUserSessionToken(token);
  if (!verified.valid || !verified.payload) {
    return null;
  }

  const { payload } = verified;

  if (isMongoConfigured()) {
    try {
      const users = await withTimeout(getUsersCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
      const user = await users.findOne({ id: payload.userId });
      if (!user || !user.isVerified || user.tokenVersion !== payload.tokenVersion) {
        return null;
      }
      return toPublicUser(user);
    } catch {
      return null;
    }
  }

  return {
    id: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
    isVerified: true,
    createdAt: new Date().toISOString(),
  };
}
