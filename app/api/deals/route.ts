import { NextResponse } from "next/server";
import { getDealsDb } from "@/lib/db/restaurants";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const deals = await getDealsDb();
    return NextResponse.json({ deals, total: deals.length });
  } catch (error) {
    console.error("[GET /api/deals] Error:", error);
    return NextResponse.json({ error: "Failed to fetch deals", deals: [] }, { status: 500 });
  }
}
