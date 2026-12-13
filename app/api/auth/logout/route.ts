import { NextRequest, NextResponse } from "next/server";
import { revokeSessionToken, USER_COOKIE_NAME, verifySameOrigin } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const token = request.cookies.get(USER_COOKIE_NAME)?.value;
  await revokeSessionToken(token);

  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.set(USER_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}
