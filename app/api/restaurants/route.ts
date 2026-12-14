import { NextRequest, NextResponse } from "next/server";
import {
  discoverPublishedRestaurants,
  findPublishedRestaurantsByIds,
  getDiscoverySuggestionsFromMongo,
} from "@/lib/db-restaurants";
import type { OrderType, SortKey } from "@/types";

export const dynamic = "force-dynamic";

const VALID_SORT_KEYS = new Set<SortKey | "relevance">([
  "recommended",
  "relevance",
  "best-deal",
  "lowest-price",
  "highest-rated",
  "nearest",
  "most-popular",
]);

const VALID_SERVICE_MODES = new Set<OrderType>(["dine-in", "takeaway", "delivery"]);

function parseCsvParam(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Support resolving specific restaurant IDs (e.g. for Compare and Favorites)
    const idsParam = searchParams.get("ids") || searchParams.get("id");
    if (idsParam) {
      const ids = parseCsvParam(idsParam);
      const restaurants = await findPublishedRestaurantsByIds(ids);

      return NextResponse.json(
        {
          restaurants,
          total: restaurants.length,
          source: "verified_manual",
          isFallback: false,
        },
        { status: 200 }
      );
    }

    const query = searchParams.get("q") || "";
    if (query.trim().length > 80) {
      return NextResponse.json(
        {
          error: "Search query must be 80 characters or fewer.",
          restaurants: [],
          total: 0,
          page: 1,
          limit: 12,
          totalPages: 0,
        },
        { status: 400 }
      );
    }

    const rawCity = searchParams.get("city");
    const city =
      rawCity && rawCity.toLowerCase() !== "all" && rawCity.toLowerCase() !== "all cities"
        ? rawCity.trim()
        : "";

    // Autocomplete suggestions endpoint
    if (searchParams.get("suggest") === "1") {
      const suggestions = await getDiscoverySuggestionsFromMongo(query, city, 6);
      return NextResponse.json({ suggestions }, { status: 200 });
    }

    const area = searchParams.get("area")?.trim() || "";
    const categories = parseCsvParam(searchParams.get("category"));
    const cuisines = parseCsvParam(searchParams.get("cuisine"));
    const priceBuckets = parseCsvParam(searchParams.get("price"));
    const features = parseCsvParam(searchParams.get("feature"));
    const tags = parseCsvParam(searchParams.get("tag"));

    const serviceModes = parseCsvParam(searchParams.get("mode") || searchParams.get("channel"))
      .map((m) => m.toLowerCase())
      .filter((m): m is OrderType => VALID_SERVICE_MODES.has(m as OrderType));

    const ratingRaw = searchParams.get("rating");
    const parsedRating = ratingRaw ? parseFloat(ratingRaw) : NaN;
    const minRating =
      Number.isFinite(parsedRating) && parsedRating > 0 && parsedRating <= 5 ? parsedRating : null;

    const distanceRaw = searchParams.get("distance");
    const parsedDistance = distanceRaw ? parseFloat(distanceRaw) : NaN;
    const maxDistanceKm =
      Number.isFinite(parsedDistance) && parsedDistance > 0 && parsedDistance <= 100
        ? parsedDistance
        : null;

    const latRaw = searchParams.get("lat");
    const lngRaw = searchParams.get("lng");
    const parsedLat = latRaw ? parseFloat(latRaw) : NaN;
    const parsedLng = lngRaw ? parseFloat(lngRaw) : NaN;
    const userLocation =
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180
        ? { lat: parsedLat, lng: parsedLng }
        : null;

    const openNow = searchParams.get("open") === "true" || searchParams.get("open") === "1";
    const offersOnly = searchParams.get("deals") === "true" || searchParams.get("deals") === "1";
    const vegOnly = searchParams.get("veg") === "true" || searchParams.get("veg") === "1";

    const rawSort = (searchParams.get("sort") || "recommended").toLowerCase();
    const sort = VALID_SORT_KEYS.has(rawSort as SortKey | "relevance")
      ? (rawSort as SortKey | "relevance")
      : "recommended";

    const limitParam = searchParams.get("limit");
    const parsedLimit = limitParam ? parseInt(limitParam, 10) : 12;
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 50) : 12;

    const pageParam = searchParams.get("page");
    const parsedPage = pageParam ? parseInt(pageParam, 10) : 1;
    const page = Number.isFinite(parsedPage) ? Math.max(parsedPage, 1) : 1;

    const result = await discoverPublishedRestaurants({
      query,
      city,
      area,
      categories,
      cuisines,
      priceBuckets,
      minRating,
      maxDistanceKm,
      serviceModes,
      openNow,
      offersOnly,
      vegOnly,
      features,
      tags,
      sort,
      userLocation,
      page,
      limit,
    });

    return NextResponse.json(
      {
        ...result,
        source: "verified_manual",
        isFallback: false,
        providerNotice: null,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/restaurants] Internal Error:", error);
    return NextResponse.json(
      {
        error: "Failed to load restaurants from database",
        restaurants: [],
        source: "verified_manual",
        isFallback: false,
        total: 0,
        page: 1,
        limit: 12,
        totalPages: 0,
        facets: { areas: [], cuisines: [] },
      },
      { status: 500 }
    );
  }
}
