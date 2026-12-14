import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkRateLimit,
  recordFailedLogin,
  resetLoginAttempts,
  signAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { verifyCsrfOrigin } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${rateCheck.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { email, password } = body as { email?: unknown; password?: unknown };
    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (!adminEmail) {
      return NextResponse.json(
        { error: "Admin authentication is not configured on the server." },
        { status: 503 }
      );
    }

    if (email.trim().toLowerCase() !== adminEmail) {
      recordFailedLogin(ip);
      return NextResponse.json({ error: "Invalid admin email or password." }, { status: 401 });
    }

    const isValid = await verifyAdminCredentials(password);
    if (!isValid) {
      recordFailedLogin(ip);
      return NextResponse.json({ error: "Invalid admin email or password." }, { status: 401 });
    }

    resetLoginAttempts(ip);

    const token = signAdminSessionToken(adminEmail);
    const response = NextResponse.json({ success: true, email: adminEmail }, { status: 200 });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error("[Admin Login Error]:", (error as Error).message);
    return NextResponse.json({ error: "An internal server error occurred." }, { status: 500 });
  }
}
