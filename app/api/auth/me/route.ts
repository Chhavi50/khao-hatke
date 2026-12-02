import { NextRequest, NextResponse } from "next/server";
import { checkRequestUserAuth } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = checkRequestUserAuth(request);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user: auth.user }, { status: 200 });
}
