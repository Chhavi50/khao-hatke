import { NextRequest, NextResponse } from "next/server";
import { searchRestaurantsWithProvider } from "@/services/places-provider";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const city = searchParams.get("city") || "Chandigarh";
    const category = searchParams.get("category") || undefined;
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Math.min(Math.max(parseInt(limitParam, 10) || 20, 1), 50) : 20;

    const result = await searchRestaurantsWithProvider({
      query,
      city,
      category,
      limit,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("[GET /api/restaurants] Internal Error:", error);
    return NextResponse.json(
      {
        error: "Failed to load restaurants",
        restaurants: [],
        source: "curated_demo",
        isFallback: true,
        total: 0,
      },
      { status: 500 }
    );
  }
}
