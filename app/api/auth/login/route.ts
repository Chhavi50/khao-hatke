import { NextRequest, NextResponse } from "next/server";
import {
  authenticateUserAccount,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getClientIp,
  normalizeEmail,
  SESSION_PERSISTENT_MAX_AGE_SECONDS,
  signUserSessionToken,
  USER_COOKIE_NAME,
  validateEmailFormat,
  verifySameOrigin,
} from "@/lib/user-auth";
import { checkRateLimit, recordFailedLogin, resetLoginAttempts } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const ip = getClientIp(request);
    const ipRateKey = `user_ip:${ip}`;
    const ipRateCheck = await checkRateLimit(ipRateKey);
    if (!ipRateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${ipRateCheck.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { email, password, rememberMe } = body as {
      email?: unknown;
      password?: unknown;
      rememberMe?: unknown;
    };
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    if (validateEmailFormat(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const normalizedEmail = normalizeEmail(email);
    const emailRateKey = `user_email:${normalizedEmail}`;
    const emailRateCheck = await checkRateLimit(emailRateKey);
    if (!emailRateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${emailRateCheck.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const user = await authenticateUserAccount(normalizedEmail, password);
    if (!user) {
      await Promise.all([recordFailedLogin(ipRateKey), recordFailedLogin(emailRateKey)]);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await Promise.all([resetLoginAttempts(ipRateKey), resetLoginAttempts(emailRateKey)]);
    const shouldRemember = rememberMe !== false;
    const token = signUserSessionToken(user, shouldRemember);

    const response = NextResponse.json({ success: true, user }, { status: 200 });
    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(shouldRemember ? { maxAge: SESSION_PERSISTENT_MAX_AGE_SECONDS } : {}),
    });
    if (!request.cookies.get(CSRF_COOKIE_NAME)?.value) {
      response.cookies.set(CSRF_COOKIE_NAME, generateCsrfToken(), {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }

    return response;
  } catch (error) {
    console.error("[POST /api/auth/login] Error:", error);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
