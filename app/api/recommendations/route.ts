import { NextRequest, NextResponse } from "next/server";
import { getPublishedRestaurants } from "@/lib/db/restaurants";
import { getAuthenticatedUser } from "@/lib/user-auth";
import { listUserFavorites } from "@/services/favorites";
import {
  getPersonalizedRecommendations,
  type BudgetFilter,
} from "@/services/recommendations";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      prompt?: unknown;
      mood?: unknown;
      budget?: unknown;
      vegOnly?: unknown;
      city?: unknown;
      favoriteIds?: unknown;
      limit?: unknown;
    };

    const clientFavs = Array.isArray(body.favoriteIds)
      ? body.favoriteIds.filter((id): id is string => typeof id === "string")
      : [];

    // Merge authenticated user's MongoDB favorites when signed in
    const authUser = await getAuthenticatedUser(request);
    let mergedFavs = clientFavs;
    if (authUser) {
      try {
        const dbFavs = await listUserFavorites(authUser.id);
        mergedFavs = [...new Set([...clientFavs, ...dbFavs.restaurantIds])];
      } catch {
        // Ignore favorites lookup failure and continue with clientFavs
      }
    }

    const restaurants = await getPublishedRestaurants();
    const budget: BudgetFilter =
      body.budget === "under-400" || body.budget === "400-800" || body.budget === "800-plus"
        ? body.budget
        : "any";

    const result = await getPersonalizedRecommendations(restaurants, {
      prompt: typeof body.prompt === "string" ? body.prompt.slice(0, 140) : "",
      mood: typeof body.mood === "string" ? body.mood : "",
      budget,
      vegOnly: Boolean(body.vegOnly),
      city: typeof body.city === "string" ? body.city : "",
      favoriteIds: mergedFavs,
      limit: typeof body.limit === "number" ? Math.min(Math.max(body.limit, 1), 6) : 3,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[POST /api/recommendations] Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Unable to generate recommendations right now." },
      { status: 500 }
    );
  }
}
