import { NextRequest, NextResponse } from "next/server";
import { searchRestaurantsWithProvider, getRestaurantByIdOrSlug } from "@/services/places-provider";
import { findPublishedRestaurants, findPublishedRestaurantsByIds } from "@/lib/db-restaurants";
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

      // Check MongoDB first
      const dbFound = await findPublishedRestaurantsByIds(ids);
      const foundIds = new Set(dbFound.map((r) => r.id).concat(dbFound.map((r) => r.slug)));
      const missingIds = ids.filter((id) => !foundIds.has(id));

      const fallbackResolved =
        missingIds.length > 0
          ? await Promise.all(missingIds.map((id) => getRestaurantByIdOrSlug(id)))
          : [];

      const restaurants = [
        ...dbFound,
        ...fallbackResolved.filter((r): r is Restaurant => r !== undefined),
      ];

      return NextResponse.json(
        {
          restaurants,
          total: restaurants.length,
          source: dbFound.length > 0 ? "verified_manual" : "live_or_cached",
          isFallback: false,
        },
        { status: 200 }
      );
    }

    const query = searchParams.get("q") || "";
    const rawCity = searchParams.get("city");
    const city = rawCity && rawCity.toLowerCase() !== "all" ? rawCity : "";
    const category = searchParams.get("category") || undefined;
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Math.min(Math.max(parseInt(limitParam, 10) || 20, 1), 50) : 20;

    // Check MongoDB Atlas / Local MongoDB for active, published restaurants first
    const dbRestaurants = await findPublishedRestaurants({
      query,
      city,
      category,
      limit,
    });

    if (dbRestaurants.length > 0) {
      return NextResponse.json(
        {
          restaurants: dbRestaurants,
          total: dbRestaurants.length,
          source: "verified_manual",
          isFallback: false,
          providerNotice: null,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
          },
        }
      );
    }

    // Fall back to external provider (Google Places API or Curated Demo Data)
    const result = await searchRestaurantsWithProvider({
      query,
      city: city || "Chandigarh",
      category,
      limit,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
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
