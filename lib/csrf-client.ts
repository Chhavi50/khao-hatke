"use client";

export const CSRF_COOKIE_NAME = "khao_csrf_token";

export function getCsrfTokenFromCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CSRF_COOKIE_NAME}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : "";
}

export function csrfHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getCsrfTokenFromCookie();
  return token ? { ...extra, "X-CSRF-Token": token } : extra;
}
