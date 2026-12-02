import { NextResponse } from "next/server";
import { getOrCreateUserId } from "@/lib/user-session";
import { FavoritesError, removeUserFavorite } from "@/services/favorites";

export const dynamic = "force-dynamic";

function handleFavoritesError(error: unknown) {
  if (error instanceof FavoritesError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  console.error("[favorites]", error);
  return NextResponse.json({ error: "Internal server error", code: "INTERNAL_ERROR" }, { status: 500 });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
): Promise<NextResponse<{ restaurantId: string } | { error: string; code: string }>> {
  try {
    const userId = getOrCreateUserId();
    await removeUserFavorite(userId, params.id);
    return NextResponse.json({ restaurantId: params.id });
  } catch (error) {
    return handleFavoritesError(error);
  }
}
