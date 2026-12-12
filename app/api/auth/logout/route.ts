import { NextRequest, NextResponse } from "next/server";
import { clearUserSessionCookie, verifyCsrfOrigin } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const response = NextResponse.json({ success: true }, { status: 200 });
  clearUserSessionCookie(response);
  return response;
}
