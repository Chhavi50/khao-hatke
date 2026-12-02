import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { getAuthenticatedUserFromCookies } from "@/lib/user-auth";

export const USER_ID_COOKIE = "khao_hatke_uid";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Resolve the current user id from the signed user session if logged in,
 * or fall back to the anonymous session cookie.
 */
export function getOrCreateUserId(): string {
  const authUser = getAuthenticatedUserFromCookies();
  if (authUser) {
    return authUser.id;
  }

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
