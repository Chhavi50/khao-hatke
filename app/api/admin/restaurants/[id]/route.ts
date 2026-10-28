import { NextRequest, NextResponse } from "next/server";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import { getRestaurantsCollection } from "@/lib/mongodb";
import { restaurants as demoRestaurants } from "@/data/restaurants";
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
    const collection = await getRestaurantsCollection();
    const doc = await collection.findOne({ $or: [{ id }, { slug: id }] });

    if (doc) {
      const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
      return NextResponse.json({
        restaurant: {
          ...rest,
          id: rest.id || String(_id),
          published: rest.published ?? true,
          active: rest.active ?? true,
        },
      });
    }

    // Check demo fallback
    const demo = demoRestaurants.find((r) => r.id === id || r.slug === id);
    if (demo) {
      return NextResponse.json({
        restaurant: {
          ...demo,
          published: true,
          active: true,
        },
      });
    }

    return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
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

    const collection = await getRestaurantsCollection();
    const existing = await collection.findOne({ $or: [{ id }, { slug: id }] });

    if (!existing) {
      return NextResponse.json({ error: "Restaurant not found in database to edit." }, { status: 404 });
    }

    // Disallow overwriting immutable fields like id or slug
    const {
      id: _ignoredId,
      slug: _ignoredSlug,
      _id: _ignoredMongoId,
      createdAt: _ignoredCreatedAt,
      ...updatableFields
    } = body;

    const now = new Date().toISOString();
    const updatePayload = {
      ...updatableFields,
      updatedAt: now,
      lastUpdated: now.split("T")[0],
    };

    if (updatePayload.name) updatePayload.name = String(updatePayload.name).trim();
    if (updatePayload.city) updatePayload.city = String(updatePayload.city).trim();
    if (updatePayload.contactPhone) {
      updatePayload.phoneNumber = String(updatePayload.contactPhone).trim();
    }

    await collection.updateOne(
      { $or: [{ id }, { slug: id }] },
      { $set: updatePayload }
    );

    const updated = await collection.findOne({ $or: [{ id }, { slug: id }] });
    return NextResponse.json({ success: true, restaurant: updated });
  } catch (error) {
    console.error(`[Admin PUT /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json({ error: "Failed to update restaurant." }, { status: 500 });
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

    const collection = await getRestaurantsCollection();
    const existing = await collection.findOne({ $or: [{ id }, { slug: id }] });

    if (!existing) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const updates: Partial<Restaurant> = {
      updatedAt: new Date().toISOString(),
    };

    if (body.published !== undefined) updates.published = Boolean(body.published);
    if (body.active !== undefined) updates.active = Boolean(body.active);

    await collection.updateOne(
      { $or: [{ id }, { slug: id }] },
      { $set: updates }
    );

    return NextResponse.json({ success: true, updates });
  } catch (error) {
    console.error(`[Admin PATCH /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json({ error: "Failed to toggle restaurant status." }, { status: 500 });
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
    const collection = await getRestaurantsCollection();
    const result = await collection.deleteOne({ $or: [{ id }, { slug: id }] });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Restaurant not found or already deleted." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Restaurant removed successfully." });
  } catch (error) {
    console.error(`[Admin DELETE /api/admin/restaurants/${id}] Error:`, error);
    return NextResponse.json({ error: "Failed to delete restaurant." }, { status: 500 });
  }
}
