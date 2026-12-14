import { NextRequest, NextResponse } from "next/server";
import { findPublicDeals } from "@/lib/db-deals";
import { getPublishedRestaurants } from "@/lib/db/restaurants";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeExpired = searchParams.get("includeExpired") === "true";

    const [rawDeals, restaurants] = await Promise.all([
      findPublicDeals({ includeExpired }),
      getPublishedRestaurants({ limit: 100 }),
    ]);

    const publishedRestaurantIds = new Set(
      restaurants.flatMap((r) => [r.id, r.slug].filter(Boolean))
    );
    const deals = rawDeals.filter((d) => publishedRestaurantIds.has(d.restaurantId));

    return NextResponse.json({
      deals,
      restaurants,
      total: deals.length,
    });
  } catch (error) {
    console.error("[GET /api/deals] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch deals", deals: [], restaurants: [] },
      { status: 500 }
    );
  }
}
