import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { getMongoDb, isMongoConfigured, withTimeout } from "@/lib/mongodb";

export const USER_COOKIE_NAME = "khao_user_session";
export const CSRF_COOKIE_NAME = "khao_csrf_token";
export const SESSION_PERSISTENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const SESSION_SHORT_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours
const DEV_FALLBACK_SECRET = "dev_khao_hatke_fallback_secret_32chars_min";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role?: "customer";
  createdAt?: string;
}

interface UserDoc extends PublicUser {
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface RevokedSessionDoc {
  jti: string;
  expiresAt: Date;
}

let usersIndexCreated = false;
let revokedIndexCreated = false;

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET must be defined with at least 16 characters in production.");
    }
    return DEV_FALLBACK_SECRET;
  }
  return secret;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmailFormat(email: string): string | null {
  const trimmed = normalizeEmail(email);
  if (!trimmed || trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return "Please enter a valid email address.";
  }
  return null;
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
  if (typeof password !== "string" || password.length < 8) {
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
  return null;
}

export function getClientIp(request: NextRequest): string {
  const reqWithIp = request as NextRequest & { ip?: string };
  if (reqWithIp.ip) return reqWithIp.ip;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

/**
 * Verifies same-origin (Origin / Referer vs Host) AND double-submit CSRF token
 * whenever the browser has a CSRF cookie set.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  if (origin) {
    if (!host) return false;
    try {
      if (new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  } else {
    const referer = request.headers.get("referer");
    if (referer) {
      if (!host) return false;
      try {
        if (new URL(referer).host !== host) return false;
      } catch {
        return false;
      }
    }
  }

  const csrfCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  if (csrfCookie) {
    const csrfHeader = request.headers.get("x-csrf-token") || "";
    const a = Buffer.from(csrfCookie);
    const b = Buffer.from(csrfHeader);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
  }

  return true;
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export async function getUsersCollection() {
  if (!isMongoConfigured()) {
    throw new Error("Database is not configured.");
  }
  const db = await withTimeout(getMongoDb(), 4000);
  const collection = db.collection<UserDoc>("users");
  if (!usersIndexCreated) {
    usersIndexCreated = true;
    Promise.all([
      collection.createIndex({ email: 1 }, { unique: true }),
      collection.createIndex({ id: 1 }, { unique: true }),
    ]).catch((err) => {
      console.warn("[MongoDB] Users index warning:", (err as Error).message);
    });
  }
  return collection;
}

async function getRevokedSessionsCollection() {
  const db = await withTimeout(getMongoDb(), 4000);
  const collection = db.collection<RevokedSessionDoc>("revoked_sessions");
  if (!revokedIndexCreated) {
    revokedIndexCreated = true;
    Promise.all([
      collection.createIndex({ jti: 1 }, { unique: true }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((err) => {
      console.warn("[MongoDB] Revoked-sessions index warning:", (err as Error).message);
    });
  }
  return collection;
}

export function signUserSessionToken(user: PublicUser, rememberMe = true): string {
  const maxAgeSeconds = rememberMe
    ? SESSION_PERSISTENT_MAX_AGE_SECONDS
    : SESSION_SHORT_MAX_AGE_SECONDS;
  const payload = {
    jti: crypto.randomUUID(),
    id: user.id,
    name: user.name,
    email: normalizeEmail(user.email),
    role: "customer" as const,
    rm: Boolean(rememberMe),
    exp: Date.now() + maxAgeSeconds * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", getAuthSecret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifyUserSessionToken(token: string | null | undefined): {
  valid: boolean;
  user?: PublicUser;
  jti?: string;
  exp?: number;
  rememberMe?: boolean;
} {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [body, signature] = parts;
  const expectedSig = crypto.createHmac("sha256", getAuthSecret()).update(body).digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      jti?: string;
      id?: string;
      name?: string;
      email?: string;
      role?: string;
      rm?: boolean;
      exp?: number;
    };
    if (!payload.exp || Date.now() > payload.exp || !payload.id || !payload.email) {
      return { valid: false };
    }
    if (payload.role !== "customer") {
      return { valid: false };
    }
    return {
      valid: true,
      jti: payload.jti,
      exp: payload.exp,
      rememberMe: payload.rm !== false,
      user: {
        id: payload.id,
        name: payload.name || payload.email.split("@")[0],
        email: payload.email,
        role: "customer",
      },
    };
  } catch {
    return { valid: false };
  }
}

export async function isSessionRevoked(jti?: string): Promise<boolean> {
  if (!jti || !isMongoConfigured()) return false;
  try {
    const col = await getRevokedSessionsCollection();
    const found = await col.findOne({ jti });
    return Boolean(found);
  } catch {
    return false;
  }
}

export async function revokeSessionToken(token: string | null | undefined): Promise<void> {
  if (!token || !isMongoConfigured()) return;
  const verified = verifyUserSessionToken(token);
  if (!verified.valid || !verified.jti || !verified.exp) return;
  try {
    const col = await getRevokedSessionsCollection();
    await col.updateOne(
      { jti: verified.jti },
      { $setOnInsert: { jti: verified.jti, expiresAt: new Date(verified.exp) } },
      { upsert: true }
    );
  } catch (err) {
    console.warn("[Auth] Failed to record revoked session:", (err as Error).message);
  }
}

export function getAuthenticatedUserFromCookies(): PublicUser | null {
  try {
    const token = cookies().get(USER_COOKIE_NAME)?.value;
    const result = verifyUserSessionToken(token);
    return result.valid && result.user ? result.user : null;
  } catch {
    return null;
  }
}

export function checkRequestUserAuth(request: NextRequest): {
  authenticated: boolean;
  user?: PublicUser;
  rememberMe?: boolean;
} {
  const token = request.cookies.get(USER_COOKIE_NAME)?.value;
  const result = verifyUserSessionToken(token);
  return { authenticated: result.valid, user: result.user, rememberMe: result.rememberMe };
}

export async function verifyRequestUserAuthAsync(request: NextRequest): Promise<{
  authenticated: boolean;
  user?: PublicUser;
  rememberMe?: boolean;
}> {
  const token = request.cookies.get(USER_COOKIE_NAME)?.value;
  const result = verifyUserSessionToken(token);
  if (!result.valid || !result.user) {
    return { authenticated: false };
  }
  if (await isSessionRevoked(result.jti)) {
    return { authenticated: false };
  }
  return { authenticated: true, user: result.user, rememberMe: result.rememberMe };
}

export async function createUserAccount(name: string, email: string, password: string): Promise<PublicUser> {
  const collection = await getUsersCollection();
  const normalizedEmail = normalizeEmail(email);
  const existing = await collection.findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date().toISOString();
  const id = `usr_${crypto.randomUUID()}`;

  const doc: UserDoc = {
    id,
    name: name.trim(),
    email: normalizedEmail,
    role: "customer",
    passwordHash,
    createdAt: now,
    updatedAt: now,
  };

  await collection.insertOne(doc);
  return {
    id: doc.id,
    name: doc.name,
    email: doc.email,
    role: "customer",
    createdAt: doc.createdAt,
  };
}

export async function authenticateUserAccount(email: string, password: string): Promise<PublicUser | null> {
  const collection = await getUsersCollection();
  const normalizedEmail = normalizeEmail(email);
  const user = await collection.findOne({ email: normalizedEmail });
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "customer",
    createdAt: user.createdAt,
  };
}

export async function getUserProfileById(id: string): Promise<PublicUser | null> {
  if (!id) return null;
  const collection = await getUsersCollection();
  const user = await collection.findOne({ id }, { projection: { passwordHash: 0 } });
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "customer",
    createdAt: user.createdAt,
  };
}

export async function updateUserProfileName(id: string, name: string): Promise<PublicUser | null> {
  if (!id) return null;
  const collection = await getUsersCollection();
  const now = new Date().toISOString();
  await collection.updateOne(
    { id },
    { $set: { name: name.trim(), updatedAt: now } }
  );
  return getUserProfileById(id);
}
