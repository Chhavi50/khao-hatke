import { NextRequest, NextResponse } from "next/server";
import {
  getUserProfileById,
  SESSION_PERSISTENT_MAX_AGE_SECONDS,
  signUserSessionToken,
  updateUserProfileName,
  USER_COOKIE_NAME,
  validateFullName,
  verifyRequestUserAuthAsync,
  verifySameOrigin,
} from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await verifyRequestUserAuthAsync(request);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const profile = await getUserProfileById(auth.user.id);
    if (!profile) {
      return NextResponse.json({ error: "User account not found." }, { status: 404 });
    }
    return NextResponse.json({ user: profile }, { status: 200 });
  } catch (error) {
    console.error("[GET /api/auth/profile] Error:", error);
    return NextResponse.json({ error: "Unable to load profile." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const auth = await verifyRequestUserAuthAsync(request);
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { name } = body as { name?: unknown };
    if (typeof name !== "string") {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }

    const nameError = validateFullName(name);
    if (nameError) {
      return NextResponse.json({ error: nameError }, { status: 400 });
    }

    const updated = await updateUserProfileName(auth.user.id, name);
    if (!updated) {
      return NextResponse.json({ error: "User account not found." }, { status: 404 });
    }

    const shouldRemember = auth.rememberMe !== false;
    const refreshedToken = signUserSessionToken(updated, shouldRemember);
    const response = NextResponse.json({ success: true, user: updated }, { status: 200 });
    response.cookies.set(USER_COOKIE_NAME, refreshedToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(shouldRemember ? { maxAge: SESSION_PERSISTENT_MAX_AGE_SECONDS } : {}),
    });

    return response;
  } catch (error) {
    console.error("[PATCH /api/auth/profile] Error:", error);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
