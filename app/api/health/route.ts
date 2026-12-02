import { NextResponse } from "next/server";
import { getMongoDb, isMongoConfigured, withTimeout } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { status: "ok", database: "not_configured" },
      { status: 200 }
    );
  }

  try {
    const db = await withTimeout(getMongoDb(), 3000, "Health check database timeout");
    const ping = await withTimeout(db.command({ ping: 1 }), 2000, "Health check ping timeout");
    if (ping?.ok === 1) {
      return NextResponse.json(
        { status: "ok", database: "connected" },
        { status: 200 }
      );
    }
    return NextResponse.json(
      { status: "degraded", database: "unhealthy" },
      { status: 503 }
    );
  } catch (error) {
    console.error("[GET /api/health] Database health check failed:", (error as Error).message);
    return NextResponse.json(
      { status: "error", database: "disconnected" },
      { status: 503 }
    );
  }
}
