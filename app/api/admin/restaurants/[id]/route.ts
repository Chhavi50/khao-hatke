import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import {
  findAdminRestaurantByIdOrSlug,
  updateAdminRestaurant,
  deleteAdminRestaurant,
} from "@/lib/db-restaurants";
import type { Restaurant } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  const { id } = params;
  try {
    const restaurant = await findAdminRestaurantByIdOrSlug(id);
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    return NextResponse.json({ restaurant });
  } catch (error) {
    console.error(`[Admin GET /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json({ error: "Failed to load restaurant." }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  const { id } = params;
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const existing = await findAdminRestaurantByIdOrSlug(id);
    if (!existing) {
      return NextResponse.json({ error: "Restaurant not found in database to edit." }, { status: 404 });
    }

    // Disallow overwriting immutable fields like id or slug or _id
    const {
      id: _ignoredId,
      slug: _ignoredSlug,
      _id: _ignoredLegacyId,
      createdAt: _ignoredCreatedAt,
      ...updatableFields
    } = body;

    const now = new Date().toISOString();
    const updatePayload: Partial<Restaurant> = {
      ...updatableFields,
      updatedAt: now,
      lastUpdated: now.split("T")[0],
    };

    if (updatePayload.name) updatePayload.name = String(updatePayload.name).trim();
    if (updatePayload.city) updatePayload.city = String(updatePayload.city).trim();
    if (updatePayload.contactPhone) {
      updatePayload.phoneNumber = String(updatePayload.contactPhone).trim();
    }

    if (updatePayload.name !== undefined && (!String(updatePayload.name).trim())) {
      return NextResponse.json({ error: "Restaurant name cannot be empty." }, { status: 400 });
    }
    if (updatePayload.city !== undefined && (!String(updatePayload.city).trim())) {
      return NextResponse.json({ error: "City cannot be empty." }, { status: 400 });
    }

    const updated = await updateAdminRestaurant(id, updatePayload);
    if (!updated) {
      return NextResponse.json({ error: "Failed to save update." }, { status: 500 });
    }

    // Revalidate affected pages
    try {
      revalidatePath("/");
      revalidatePath("/restaurants");
      revalidatePath("/admin/restaurants");
      revalidatePath("/admin");
      if (updated.slug) revalidatePath(`/restaurants/${updated.slug}`);
      if (updated.id) revalidatePath(`/restaurants/${updated.id}`);
    } catch (revalErr) {
      console.warn("[Revalidate Warning]:", revalErr);
    }

    return NextResponse.json({ success: true, restaurant: updated });
  } catch (error) {
    console.error(`[Admin PUT /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json(
      { error: "Failed to update restaurant." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  const { id } = params;
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const existing = await findAdminRestaurantByIdOrSlug(id);
    if (!existing) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const updates: Partial<Restaurant> = {
      updatedAt: new Date().toISOString(),
    };

    if (body.published !== undefined) updates.published = Boolean(body.published);
    if (body.active !== undefined) updates.active = Boolean(body.active);

    const updated = await updateAdminRestaurant(id, updates);

    try {
      revalidatePath("/");
      revalidatePath("/restaurants");
      revalidatePath("/admin/restaurants");
      revalidatePath("/admin");
      if (existing.slug) revalidatePath(`/restaurants/${existing.slug}`);
    } catch (revalErr) {
      console.warn("[Revalidate Warning]:", revalErr);
    }

    return NextResponse.json({ success: true, updates: updated });
  } catch (error) {
    console.error(`[Admin PATCH /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json(
      { error: "Failed to toggle restaurant status." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  const { id } = params;
  try {
    const success = await deleteAdminRestaurant(id);
    if (!success) {
      return NextResponse.json({ error: "Restaurant not found or already deleted." }, { status: 404 });
    }

    try {
      revalidatePath("/");
      revalidatePath("/restaurants");
      revalidatePath("/admin/restaurants");
      revalidatePath("/admin");
      revalidatePath(`/restaurants/${id}`);
    } catch (revalErr) {
      console.warn("[Revalidate Warning]:", revalErr);
    }

    return NextResponse.json({ success: true, message: "Restaurant removed successfully." });
  } catch (error) {
    console.error(`[Admin DELETE /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json(
      { error: "Failed to delete restaurant." },
      { status: 500 }
    );
  }
}
