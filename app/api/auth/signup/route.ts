import { NextRequest, NextResponse } from "next/server";
import {
  createUserAccount,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getClientIp,
  SESSION_PERSISTENT_MAX_AGE_SECONDS,
  signUserSessionToken,
  USER_COOKIE_NAME,
  validateEmailFormat,
  validateFullName,
  validatePasswordStrength,
  verifySameOrigin,
} from "@/lib/user-auth";
import { checkRateLimit, recordFailedLogin } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rateKey = `user_signup:${ip}`;

  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const rateCheck = await checkRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many signup attempts. Please wait ${rateCheck.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { name, email, password, confirmPassword } = body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
    };

    if (typeof name !== "string") {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }
    const nameError = validateFullName(name);
    if (nameError) {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: nameError }, { status: 400 });
    }

    if (typeof email !== "string") {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }
    const emailError = validateEmailFormat(email);
    if (emailError) {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: emailError }, { status: 400 });
    }

    if (typeof password !== "string") {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: "Password is required." }, { status: 400 });
    }
    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      await recordFailedLogin(rateKey);
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }

    const user = await createUserAccount(name, email, password);
    await recordFailedLogin(rateKey);
    const token = signUserSessionToken(user, true);

    const response = NextResponse.json({ success: true, user }, { status: 201 });
    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_PERSISTENT_MAX_AGE_SECONDS,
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
    if ((error as Error).message === "EMAIL_EXISTS") {
      await recordFailedLogin(rateKey);
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }
    console.error("[POST /api/auth/signup] Error:", error);
    return NextResponse.json({ error: "Failed to create account. Please try again." }, { status: 500 });
  }
}
