import { NextRequest, NextResponse } from "next/server";
import { findPublishedRestaurantsByIds } from "@/lib/db-restaurants";
import { findPublicDeals } from "@/lib/db-deals";
import {
  getMenuItemsDb,
  getPriceComparisonsDb,
  getPublishedRestaurants,
} from "@/lib/db/restaurants";
import { MAX_COMPARE, type CompareBundleItem } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get("ids") || "";
    const includeOptions = searchParams.get("options") === "true";

    const rawIds = idsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    // Deduplicate and enforce MAX_COMPARE (3)
    const uniqueIds = Array.from(new Set(rawIds)).slice(0, MAX_COMPARE);

    const [foundRestaurants, availableRestaurants] = await Promise.all([
      uniqueIds.length > 0 ? findPublishedRestaurantsByIds(uniqueIds) : Promise.resolve([]),
      includeOptions || uniqueIds.length < MAX_COMPARE
        ? getPublishedRestaurants({ limit: 50 })
        : Promise.resolve([]),
    ]);

    // Preserve requested order and track invalid/missing IDs
    const byIdentifier = new Map(
      foundRestaurants.flatMap((r) => [
        [r.id, r] as const,
        ...(r.slug ? [[r.slug, r] as const] : []),
      ])
    );

    const orderedRestaurants = uniqueIds
      .map((id) => byIdentifier.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    const missingIds = uniqueIds.filter((id) => !byIdentifier.has(id));

    const dealRestaurantIds = orderedRestaurants.flatMap((r) =>
      r.slug ? [r.id, r.slug] : [r.id]
    );
    const activeDeals =
      dealRestaurantIds.length > 0
        ? await findPublicDeals({ includeExpired: false, restaurantIds: dealRestaurantIds })
        : [];

    const items: CompareBundleItem[] = await Promise.all(
      orderedRestaurants.map(async (restaurant) => {
        const [menu, priceComparisons] = await Promise.all([
          getMenuItemsDb(restaurant.id),
          getPriceComparisonsDb(restaurant.id),
        ]);
        const restaurantDeals = activeDeals.filter(
          (d) => d.restaurantId === restaurant.id || (restaurant.slug && d.restaurantId === restaurant.slug)
        );
        return {
          restaurant,
          menu,
          priceComparisons,
          deals: restaurantDeals,
        };
      })
    );

    return NextResponse.json(
      {
        items,
        missingIds,
        availableRestaurants,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/compare] Error:", error);
    return NextResponse.json(
      { error: "Failed to load comparison data.", items: [], missingIds: [], availableRestaurants: [] },
      { status: 500 }
    );
  }
}
