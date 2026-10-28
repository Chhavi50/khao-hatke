import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "khao_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

// In-memory rate limiting map for login attempts: ip -> { count, lockUntil }
const loginAttempts = new Map<string, { count: number; lockUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record) return { allowed: true };

  if (record.lockUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockUntil - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  if (record.lockUntil <= now && record.count >= MAX_ATTEMPTS) {
    loginAttempts.delete(ip);
  }

  return { allowed: true };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const record = loginAttempts.get(ip) || { count: 0, lockUntil: 0 };
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS) {
    record.lockUntil = now + LOCKOUT_MS;
  }
  loginAttempts.set(ip, record);
}

export function resetLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    // Fallback secret for development if not yet set, but logged as warning
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET must be defined with at least 16 characters in production.");
    }
    return "dev_khao_hatke_fallback_secret_32chars_min";
  }
  return secret;
}

export function signSessionToken(email: string): string {
  const payload = {
    email: email.toLowerCase().trim(),
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const secret = getAuthSecret();
  const signature = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): { valid: boolean; email?: string } {
  if (!token || typeof token !== "string") return { valid: false };

  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [body, signature] = parts;
  const secret = getAuthSecret();
  const expectedSig = crypto.createHmac("sha256", secret).update(body).digest("base64url");

  // Constant-time comparison
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || Date.now() > payload.exp) {
      return { valid: false };
    }
    return { valid: true, email: payload.email };
  } catch {
    return { valid: false };
  }
}

export async function verifyAdminCredentials(password: string): Promise<boolean> {
  const expectedHash = process.env.ADMIN_PASSWORD_HASH;
  if (!expectedHash) {
    console.error("[Admin Auth] ADMIN_PASSWORD_HASH is not set in environment.");
    return false;
  }
  return bcrypt.compare(password, expectedHash);
}

export function isAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_EMAIL &&
    process.env.ADMIN_PASSWORD_HASH &&
    process.env.AUTH_SECRET
  );
}

export async function isAuthenticatedAdmin(): Promise<boolean> {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(sessionCookie).valid;
}

export function checkRequestAdminAuth(request: NextRequest): { authenticated: boolean; email?: string } {
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const result = verifySessionToken(sessionCookie);
  return { authenticated: result.valid, email: result.email };
}
