import { NextRequest, NextResponse } from "next/server";
import { verifyRequestUserAuthAsync, verifySameOrigin } from "@/lib/user-auth";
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
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<{ restaurantId: string } | { error: string; code: string }>> {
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
        { error: "Please sign in to manage favorites.", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    await removeUserFavorite(auth.user.id, params.id);
    return NextResponse.json({ restaurantId: params.id });
  } catch (error) {
    return handleFavoritesError(error);
  }
}
