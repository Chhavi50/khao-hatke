import { NextRequest, NextResponse } from "next/server";
import {
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getUserProfileById,
  verifyRequestUserAuthAsync,
} from "@/lib/user-auth";

export const dynamic = "force-dynamic";

function attachCsrfCookieIfNeeded(request: NextRequest, response: NextResponse) {
  if (!request.cookies.get(CSRF_COOKIE_NAME)?.value) {
    response.cookies.set(CSRF_COOKIE_NAME, generateCsrfToken(), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }
  return response;
}

export async function GET(request: NextRequest) {
  const auth = await verifyRequestUserAuthAsync(request);
  if (!auth.authenticated || !auth.user) {
    return attachCsrfCookieIfNeeded(
      request,
      NextResponse.json({ authenticated: false, user: null }, { status: 200 })
    );
  }

  try {
    const freshUser = await getUserProfileById(auth.user.id);
    if (!freshUser) {
      return attachCsrfCookieIfNeeded(
        request,
        NextResponse.json({ authenticated: false, user: null }, { status: 200 })
      );
    }
    return attachCsrfCookieIfNeeded(
      request,
      NextResponse.json({ authenticated: true, user: freshUser }, { status: 200 })
    );
  } catch {
    return attachCsrfCookieIfNeeded(
      request,
      NextResponse.json({ authenticated: true, user: auth.user }, { status: 200 })
    );
  }
}
