import { NextRequest, NextResponse } from "next/server";
import { verifyRequestUserAuthAsync, verifySameOrigin } from "@/lib/user-auth";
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

export async function GET(
  request: NextRequest
): Promise<NextResponse<FavoritesListResponse | { error: string; code: string }>> {
  try {
    const auth = await verifyRequestUserAuthAsync(request);
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json(
        { error: "Authentication required", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const list = await listUserFavorites(auth.user.id);
    return NextResponse.json(list);
  } catch (error) {
    return handleFavoritesError(error);
  }
}

export async function POST(
  request: NextRequest
): Promise<NextResponse<FavoriteActionResponse | { error: string; code: string }>> {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: "Cross-origin request blocked", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const auth = await verifyRequestUserAuthAsync(request);
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json(
        { error: "Please sign in to save favorites.", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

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

    const favorite = await addUserFavorite(auth.user.id, body.restaurantId.trim());
    return NextResponse.json(
      { favorite, restaurantId: favorite.restaurantId },
      { status: 201 }
    );
  } catch (error) {
    return handleFavoritesError(error);
  }
}
