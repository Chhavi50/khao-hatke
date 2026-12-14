import { NextRequest, NextResponse } from "next/server";

const USER_COOKIE_NAME = "khao_user_session";
const ADMIN_COOKIE_NAME = "khao_admin_session";

const PROTECTED_USER_PATHS = ["/profile"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!adminToken || !adminToken.includes(".")) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  const isProtectedUser = PROTECTED_USER_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isProtectedUser) {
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
  matcher: ["/profile/:path*", "/admin/:path*"],
};
