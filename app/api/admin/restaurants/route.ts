import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import { createAdminRestaurant, getAllAdminRestaurants } from "@/lib/db-restaurants";
import { verifyCsrfOrigin } from "@/lib/user-auth";
import type { Cuisine, Restaurant, RestaurantCategory } from "@/types";

export const dynamic = "force-dynamic";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: NextRequest) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const restaurants = await getAllAdminRestaurants();
    return NextResponse.json({ restaurants, total: restaurants.length });
  } catch (error) {
    console.error("[GET /api/admin/restaurants] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to fetch restaurants." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const {
      name,
      description,
      city,
      address,
      category,
      cuisines,
      priceForTwo,
      bestPrice,
      offer,
      image,
      openingHours,
      isVeg,
    } = body as Record<string, unknown>;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof address !== "string" ||
      !address.trim()
    ) {
      return NextResponse.json(
        { error: "Name, city, and address are required." },
        { status: 400 }
      );
    }

    const cleanName = name.trim();
    const baseSlug = slugify(cleanName) || `restaurant-${Date.now()}`;
    const existing = await getAllAdminRestaurants();
    const hasSlug = existing.some((r) => r.slug === baseSlug);
    const slug = hasSlug ? `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}` : baseSlug;

    const imageUrl =
      typeof image === "string" && image.trim()
        ? image.trim()
        : "/placeholder-restaurant.svg";

    const parsedPrice =
      typeof priceForTwo === "number" && Number.isFinite(priceForTwo) && priceForTwo > 0
        ? priceForTwo
        : Number(priceForTwo) > 0
          ? Number(priceForTwo)
          : null;

    const parsedBestPrice =
      typeof bestPrice === "number" && Number.isFinite(bestPrice) && bestPrice > 0
        ? bestPrice
        : Number(bestPrice) > 0
          ? Number(bestPrice)
          : parsedPrice;

    const cuisineList: Cuisine[] = Array.isArray(cuisines)
      ? cuisines.filter((c): c is Cuisine => typeof c === "string" && c.trim().length > 0)
      : ["Indian"];

    const now = new Date().toISOString();
    const newRestaurant: Restaurant = {
      id: crypto.randomUUID(),
      slug,
      name: cleanName,
      description:
        typeof description === "string" && description.trim()
          ? description.trim()
          : `${cleanName} in ${city.trim()}`,
      image: imageUrl,
      images: [imageUrl],
      city: city.trim(),
      address: address.trim(),
      category: (typeof category === "string" && category.trim()
        ? category.trim()
        : "Restaurant") as RestaurantCategory,
      cuisines: cuisineList.length > 0 ? cuisineList : ["Indian"],
      tags: ["Friends"],
      features: ["Dine-in"],
      rating: 4.5,
      reviewCount: 1,
      priceForTwo: parsedPrice,
      openNow: true,
      openingHours:
        typeof openingHours === "string" && openingHours.trim()
          ? openingHours.trim()
          : "11:00 AM – 11:00 PM",
      isVeg: Boolean(isVeg),
      bestPrice: parsedBestPrice,
      listedPrice: parsedPrice,
      offer: typeof offer === "string" && offer.trim() ? offer.trim() : undefined,
      listingSource: "verified_manual",
      pricingSource: "verified_dine_in",
      reviewsSource: "demo",
      published: true,
      active: true,
      createdAt: now,
      updatedAt: now,
      lastUpdated: now.split("T")[0],
    };

    const saved = await createAdminRestaurant(newRestaurant);
    return NextResponse.json({ success: true, restaurant: saved }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/restaurants] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to create restaurant." }, { status: 500 });
  }
}
