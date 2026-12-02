import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { getMongoDb, isMongoConfigured, withTimeout } from "@/lib/mongodb";

export const USER_COOKIE_NAME = "khao_user_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const DEV_FALLBACK_SECRET = "dev_khao_hatke_fallback_secret_32chars_min";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

interface UserDoc extends PublicUser {
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

let usersIndexCreated = false;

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

export function signUserSessionToken(user: PublicUser): string {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email.toLowerCase().trim(),
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", getAuthSecret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifyUserSessionToken(token: string | null | undefined): {
  valid: boolean;
  user?: PublicUser;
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
      id?: string;
      name?: string;
      email?: string;
      exp?: number;
    };
    if (!payload.exp || Date.now() > payload.exp || !payload.id || !payload.email) {
      return { valid: false };
    }
    return {
      valid: true,
      user: {
        id: payload.id,
        name: payload.name || payload.email.split("@")[0],
        email: payload.email,
      },
    };
  } catch {
    return { valid: false };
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
} {
  const token = request.cookies.get(USER_COOKIE_NAME)?.value;
  const result = verifyUserSessionToken(token);
  return { authenticated: result.valid, user: result.user };
}

export async function createUserAccount(name: string, email: string, password: string): Promise<PublicUser> {
  const collection = await getUsersCollection();
  const normalizedEmail = email.trim().toLowerCase();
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
    passwordHash,
    createdAt: now,
    updatedAt: now,
  };

  await collection.insertOne(doc);
  return { id: doc.id, name: doc.name, email: doc.email };
}

export async function authenticateUserAccount(email: string, password: string): Promise<PublicUser | null> {
  const collection = await getUsersCollection();
  const normalizedEmail = email.trim().toLowerCase();
  const user = await collection.findOne({ email: normalizedEmail });
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return null;

  return { id: user.id, name: user.name, email: user.email };
}
