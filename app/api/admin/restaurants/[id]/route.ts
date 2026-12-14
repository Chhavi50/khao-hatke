import { NextRequest, NextResponse } from "next/server";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import { deleteAdminRestaurant } from "@/lib/db-restaurants";
import { verifyCsrfOrigin } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const deleted = await deleteAdminRestaurant(params.id);
    if (!deleted) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/admin/restaurants/[id]] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to delete restaurant." }, { status: 500 });
  }
}
