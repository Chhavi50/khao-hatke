import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import {
  getAllAdminRestaurants,
  createAdminRestaurant,
} from "@/lib/db-restaurants";
import type { Restaurant } from "@/types";

export const dynamic = "force-dynamic";

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
}

export async function GET(request: NextRequest) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim().toLowerCase();
    const city = (searchParams.get("city") || "").trim().toLowerCase();
    const status = searchParams.get("status") || "all"; // all | published | draft | inactive

    const allRestaurants: Restaurant[] = await getAllAdminRestaurants();

    // Filter by search query
    let filtered = allRestaurants;
    if (query) {
      filtered = filtered.filter(
        (r) =>
          r.name.toLowerCase().includes(query) ||
          r.city.toLowerCase().includes(query) ||
          r.address?.toLowerCase().includes(query) ||
          r.category.toLowerCase().includes(query) ||
          r.cuisines.some((c) => c.toLowerCase().includes(query))
      );
    }

    // Filter by city
    if (city && city !== "all") {
      filtered = filtered.filter((r) => r.city.toLowerCase() === city);
    }

    // Filter by status
    if (status === "published") {
      filtered = filtered.filter((r) => r.published && r.active);
    } else if (status === "draft") {
      filtered = filtered.filter((r) => !r.published);
    } else if (status === "inactive") {
      filtered = filtered.filter((r) => !r.active);
    }

    // Compute stats across all restaurants
    const stats = {
      total: allRestaurants.length,
      published: allRestaurants.filter((r) => r.published && r.active).length,
      draft: allRestaurants.filter((r) => !r.published).length,
      inactive: allRestaurants.filter((r) => !r.active).length,
    };

    return NextResponse.json({
      restaurants: filtered,
      total: filtered.length,
      stats,
    });
  } catch (error) {
    console.error("[Admin GET /api/admin/restaurants] Error:", error);
    return NextResponse.json({ error: "Failed to load restaurants." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const {
      name,
      city,
      address,
      description,
      category,
      cuisines,
      priceForTwo,
      rating,
      image,
      images,
      openingHours,
      locality,
      state,
      postalCode,
      contactPhone,
      websiteUri,
      directionsUrl,
      coordinates,
      isVeg,
      dietary,
      serviceModes,
      features,
      tags,
      published,
      active,
    } = body;

    // Required fields validation
    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "Restaurant name is required." }, { status: 400 });
    }
    if (!city || typeof city !== "string" || !city.trim()) {
      return NextResponse.json({ error: "City is required." }, { status: 400 });
    }

    const trimmedName = name.trim();
    const trimmedCity = city.trim();
    const trimmedAddress = (address || "").trim();

    const existingList = await getAllAdminRestaurants();

    // Check for duplicate restaurant
    const duplicate = existingList.find(
      (r) =>
        r.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
        r.city.trim().toLowerCase() === trimmedCity.toLowerCase()
    );

    if (duplicate) {
      return NextResponse.json(
        { error: `A restaurant named "${trimmedName}" already exists in ${trimmedCity}.` },
        { status: 409 }
      );
    }

    // Generate unique slug
    let baseSlug = slugify(`${trimmedName}-${trimmedCity}`);
    if (!baseSlug) baseSlug = "restaurant";
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (existingList.some((r) => r.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const now = new Date().toISOString();
    const id = `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const newRestaurant: Restaurant = {
      id,
      slug: uniqueSlug,
      name: trimmedName,
      description: description?.trim() || `${trimmedName} is a dining destination in ${trimmedCity}.`,
      image:
        image?.trim() ||
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop",
      images: Array.isArray(images) && images.length > 0 ? images : [
        image?.trim() || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop",
      ],
      city: trimmedCity,
      address: trimmedAddress || `${trimmedCity}, India`,
      locality: locality?.trim() || undefined,
      state: state?.trim() || undefined,
      postalCode: postalCode?.trim() || undefined,
      category: category || "Restaurant",
      cuisines: Array.isArray(cuisines) && cuisines.length > 0 ? cuisines : ["Indian"],
      tags: Array.isArray(tags) && tags.length > 0 ? tags : ["Friends"],
      features: Array.isArray(features) && features.length > 0 ? features : ["Dine-in"],
      rating: typeof rating === "number" && !Number.isNaN(rating) ? Math.min(Math.max(rating, 0), 5) : 4.0,
      reviewCount: 0,
      priceForTwo: typeof priceForTwo === "number" ? priceForTwo : 600,
      openNow: true,
      openingHours: openingHours?.trim() || "11:00 AM – 11:00 PM",
      isVeg: Boolean(isVeg || dietary?.isVeg),
      bestPrice: null,
      listedPrice: null,
      listingSource: "verified_manual",
      pricingSource: "not_connected",
      reviewsSource: "user_submitted",
      lastUpdated: now.split("T")[0],
      createdAt: now,
      updatedAt: now,
      published: published !== undefined ? Boolean(published) : true,
      active: active !== undefined ? Boolean(active) : true,
      contactPhone: contactPhone?.trim() || undefined,
      phoneNumber: contactPhone?.trim() || undefined,
      websiteUri: websiteUri?.trim() || undefined,
      directionsUrl: directionsUrl?.trim() || undefined,
      coordinates:
        coordinates && Number.isFinite(coordinates.lat) && Number.isFinite(coordinates.lng)
          ? { lat: coordinates.lat, lng: coordinates.lng }
          : undefined,
      dietary: dietary || undefined,
      serviceModes: serviceModes || { dineIn: true, takeaway: true, delivery: false },
    };

    const saved = await createAdminRestaurant(newRestaurant);

    // Revalidate paths so homepage, discovery, and admin lists show fresh data immediately
    try {
      revalidatePath("/");
      revalidatePath("/restaurants");
      revalidatePath("/admin/restaurants");
      revalidatePath("/admin");
      revalidatePath(`/restaurants/${saved.slug}`);
    } catch (revalErr) {
      console.warn("[Revalidate Warning]:", revalErr);
    }

    return NextResponse.json({ success: true, restaurant: saved }, { status: 201 });
  } catch (error) {
    console.error("[Admin POST /api/admin/restaurants] Error:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to create restaurant in MongoDB." },
      { status: 500 }
    );
  }
}
