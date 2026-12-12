import { NextRequest, NextResponse } from "next/server";
import { isMongoConfigured } from "@/lib/mongodb";
import { isEmailConfigured } from "@/lib/email";
import { verifyCsrfOrigin } from "@/lib/user-auth";

export async function parseJsonBody<T extends Record<string, unknown>>(
  request: NextRequest
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  if (!verifyCsrfOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid request origin." }, { status: 403 }),
    };
  }

  try {
    const data = (await request.json()) as T;
    if (!data || typeof data !== "object") {
      return {
        ok: false,
        response: NextResponse.json({ error: "Invalid request payload." }, { status: 400 }),
      };
    }
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }),
    };
  }
}

export function ensureMongoReady(): NextResponse | null {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Set MONGODB_URI in .env.local." },
      { status: 503 }
    );
  }
  return null;
}

export function ensureEmailReady(): NextResponse | null {
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email service is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env.local." },
      { status: 503 }
    );
  }
  return null;
}
