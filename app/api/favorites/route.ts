import { NextRequest, NextResponse } from "next/server";
import { getOrCreateUserId } from "@/lib/user-session";
import { getAuthenticatedUser } from "@/lib/user-auth";
import {
  addUserFavorite,
  FavoritesError,
  listUserFavorites,
} from "@/services/favorites";
import type { FavoriteActionResponse, FavoritesListResponse } from "@/types";

export const dynamic = "force-dynamic";

function handleFavoritesError(error: unknown) {
  if (error instanceof FavoritesError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  console.error("[favorites]", error);
  return NextResponse.json({ error: "Internal server error", code: "INTERNAL_ERROR" }, { status: 500 });
}

async function resolveFavoritesUserId(request?: NextRequest): Promise<string> {
  const authUser = await getAuthenticatedUser(request);
  return authUser ? authUser.id : getOrCreateUserId();
}

export async function GET(
  request: NextRequest
): Promise<NextResponse<FavoritesListResponse | { error: string; code: string }>> {
  try {
    const userId = await resolveFavoritesUserId(request);
    const result = await listUserFavorites(userId);
    return NextResponse.json(result);
  } catch (error) {
    return handleFavoritesError(error);
  }
}

export async function POST(
  request: NextRequest
): Promise<NextResponse<FavoriteActionResponse | { error: string; code: string }>> {
  try {
    const userId = await resolveFavoritesUserId(request);

    let body: { restaurantId?: unknown };
    try {
      body = (await request.json()) as { restaurantId?: unknown };
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body", code: "INVALID_REQUEST" },
        { status: 400 }
      );
    }

    if (!body.restaurantId || typeof body.restaurantId !== "string") {
      return NextResponse.json(
        { error: "restaurantId is required", code: "INVALID_REQUEST" },
        { status: 400 }
      );
    }

    const favorite = await addUserFavorite(userId, body.restaurantId.trim());
    return NextResponse.json(
      { favorite, restaurantId: favorite.restaurantId },
      { status: 201 }
    );
  } catch (error) {
    return handleFavoritesError(error);
  }
}
