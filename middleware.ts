import { NextRequest, NextResponse } from "next/server";

const USER_COOKIE_NAME = "khao_user_session";
const DEV_FALLBACK_SECRET = "dev_khao_hatke_fallback_secret_32chars_min";

function getEdgeAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      return null;
    }
    return DEV_FALLBACK_SECRET;
  }
  return secret;
}

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return atob(normalized + pad);
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifySessionTokenEdge(
  token: string | undefined,
  requiredRole?: "admin" | "customer"
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const secret = getEdgeAuthSecret();
  if (!secret) return false;

  const [body, signature] = parts;
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
    const expectedSig = toBase64Url(sigBuffer);

    if (!timingSafeEqualString(signature, expectedSig)) {
      return false;
    }

    const payload = JSON.parse(decodeBase64Url(body)) as { exp?: number; role?: string };
    if (!payload.exp || Date.now() > payload.exp) return false;
    if (requiredRole === "customer" && payload.role !== "customer") return false;
    if (requiredRole === "admin" && payload.role === "customer") return false;
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/profile")) {
    const userToken = request.cookies.get(USER_COOKIE_NAME)?.value;
    const isValidUser = await verifySessionTokenEdge(userToken, "customer");
    if (!isValidUser) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/profile/:path*"],
};
