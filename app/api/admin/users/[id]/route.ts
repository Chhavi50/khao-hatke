import { NextRequest, NextResponse } from "next/server";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import {
  getFavoritesCollection,
  getOtpVerificationsCollection,
  getUsersCollection,
  isMongoConfigured,
  withTimeout,
} from "@/lib/mongodb";
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  toPublicUser,
  validateFullName,
  validatePasswordStrength,
  verifyCsrfOrigin,
} from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MongoDB is not configured." }, { status: 503 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const { name, email, newPassword } = body as {
      name?: unknown;
      email?: unknown;
      newPassword?: unknown;
    };

    const users = await withTimeout(getUsersCollection(), 4000);
    const existing = await users.findOne({ id: params.id });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updates: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    let incrementTokenVersion = false;

    if (typeof name === "string") {
      const nameError = validateFullName(name);
      if (nameError) {
        return NextResponse.json({ error: nameError }, { status: 400 });
      }
      updates.name = name.trim();
    }

    if (typeof email === "string") {
      const normalizedEmail = normalizeEmail(email);
      if (!isValidEmail(normalizedEmail)) {
        return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
      }
      if (normalizedEmail !== existing.email) {
        const dup = await users.findOne({ email: normalizedEmail, id: { $ne: params.id } });
        if (dup) {
          return NextResponse.json(
            { error: "Another user with this email already exists." },
            { status: 409 }
          );
        }
        updates.email = normalizedEmail;
        incrementTokenVersion = true;
      }
    }

    if (typeof newPassword === "string" && newPassword.length > 0) {
      const pwError = validatePasswordStrength(newPassword);
      if (pwError) {
        return NextResponse.json({ error: pwError }, { status: 400 });
      }
      updates.passwordHash = await hashPassword(newPassword);
      incrementTokenVersion = true;
    }

    await users.updateOne(
      { id: params.id },
      incrementTokenVersion ? { $set: updates, $inc: { tokenVersion: 1 } } : { $set: updates }
    );

    const updated = await users.findOne({ id: params.id });
    if (!updated) {
      return NextResponse.json({ error: "User not found after update." }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: toPublicUser(updated) }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/admin/users/[id]] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MongoDB is not configured." }, { status: 503 });
  }

  try {
    const users = await withTimeout(getUsersCollection(), 4000);
    const existing = await users.findOne({ id: params.id });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await users.deleteOne({ id: params.id });

    // Clean up associated favorites & OTP records
    const [favs, otps] = await Promise.all([
      getFavoritesCollection(),
      getOtpVerificationsCollection(),
    ]);
    await Promise.all([
      favs.deleteMany({ userId: params.id }),
      otps.deleteMany({ email: existing.email }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/admin/users/[id]] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to delete user." }, { status: 500 });
  }
}
