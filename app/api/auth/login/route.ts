import { NextRequest, NextResponse } from "next/server";
import {
  authenticateUserAccount,
  signUserSessionToken,
  USER_COOKIE_NAME,
} from "@/lib/user-auth";
import { checkRateLimit, recordFailedLogin, resetLoginAttempts } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rateKey = `user:${ip}`;
    const rateCheck = await checkRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${rateCheck.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { email, password } = body as { email?: unknown; password?: unknown };
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = await authenticateUserAccount(email, password);
    if (!user) {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await resetLoginAttempts(rateKey);
    const token = signUserSessionToken(user);

    const response = NextResponse.json({ success: true, user }, { status: 200 });
    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    console.error("[POST /api/auth/login] Error:", error);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
