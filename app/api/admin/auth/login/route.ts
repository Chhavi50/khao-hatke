import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  recordFailedLogin,
  resetLoginAttempts,
  verifyAdminCredentials,
  signSessionToken,
  ADMIN_COOKIE_NAME,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

    const rateCheck = await checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${rateCheck.retryAfterSeconds} seconds before trying again.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { email, password } = body;
    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const inputEmail = email.trim().toLowerCase();

    if (inputEmail !== adminEmail) {
      await recordFailedLogin(ip);
      return NextResponse.json({ error: "Invalid admin email or password." }, { status: 401 });
    }

    const isValidPassword = await verifyAdminCredentials(password);
    if (!isValidPassword) {
      await recordFailedLogin(ip);
      return NextResponse.json({ error: "Invalid admin email or password." }, { status: 401 });
    }

    // Success: clear rate limit
    await resetLoginAttempts(ip);

    const token = signSessionToken(adminEmail);
    const response = NextResponse.json({ success: true, email: adminEmail }, { status: 200 });

    const isProd = process.env.NODE_ENV === "production";
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error("[Admin Login Error]:", error);
    return NextResponse.json({ error: "An internal server error occurred." }, { status: 500 });
  }
}
