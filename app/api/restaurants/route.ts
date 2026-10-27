import { NextRequest, NextResponse } from "next/server";
import { searchRestaurantsWithProvider, getRestaurantByIdOrSlug } from "@/services/places-provider";
import type { Restaurant } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Support resolving specific restaurant IDs (e.g. for Compare and Favorites)
    const idsParam = searchParams.get("ids") || searchParams.get("id");
    if (idsParam) {
      const ids = idsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const resolved = await Promise.all(ids.map((id) => getRestaurantByIdOrSlug(id)));
      const restaurants = resolved.filter((r): r is Restaurant => r !== undefined);
      return NextResponse.json(
        {
          restaurants,
          total: restaurants.length,
          source: "live_or_cached",
          isFallback: false,
        },
        { status: 200 }
      );
    }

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
