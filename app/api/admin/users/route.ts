import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import { getUsersCollection, isMongoConfigured, withTimeout } from "@/lib/mongodb";
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  toPublicUser,
  validateFullName,
  validatePasswordStrength,
  verifyCsrfOrigin,
} from "@/lib/user-auth";
import type { UserDocument } from "@/types/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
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

    const { name, email, password } = body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };

    const rawName = typeof name === "string" ? name : "";
    const nameError = validateFullName(rawName);
    if (nameError) {
      return NextResponse.json({ error: nameError }, { status: 400 });
    }

    const normalizedEmail = normalizeEmail(typeof email === "string" ? email : "");
    if (!isValidEmail(normalizedEmail)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const rawPassword = typeof password === "string" ? password : "";
    const passwordError = validatePasswordStrength(rawPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const users = await withTimeout(getUsersCollection(), 4000);
    const existing = await users.findOne({ email: normalizedEmail });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const newUser: UserDocument = {
      id: crypto.randomUUID(),
      name: rawName.trim(),
      email: normalizedEmail,
      passwordHash: await hashPassword(rawPassword),
      role: "user",
      isVerified: true,
      verifiedAt: nowIso,
      tokenVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: null,
    };

    await users.insertOne(newUser);
    return NextResponse.json({ success: true, user: toPublicUser(newUser) }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/users] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
