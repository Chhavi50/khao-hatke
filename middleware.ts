import { NextRequest, NextResponse } from "next/server";

const USER_COOKIE_NAME = "khao_user_session";

const PROTECTED_PATHS = ["/profile"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isProtected) {
    const token = request.cookies.get(USER_COOKIE_NAME)?.value;
    if (!token || !token.includes(".")) {
      const signinUrl = new URL("/signin", request.url);
      signinUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(signinUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/profile/:path*"],
};
