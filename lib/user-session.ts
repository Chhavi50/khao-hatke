import { cookies } from "next/headers";
import { randomUUID } from "crypto";

export const USER_ID_COOKIE = "khao_hatke_uid";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Resolve the current user id from the session cookie, creating one when missing.
 * Anonymous cookie until real auth lands in Phase 6.
 */
export function getOrCreateUserId(): string {
  const cookieStore = cookies();
  const existing = cookieStore.get(USER_ID_COOKIE)?.value;

  if (existing) {
    return existing;
  }

  const userId = randomUUID();
  cookieStore.set(USER_ID_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  return userId;
}
