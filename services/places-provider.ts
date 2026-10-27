import type {
  Cuisine,
  ListingSource,
  PhotoAttribution,
  Restaurant,
  RestaurantCategory,
} from "@/types";
import { restaurants as demoRestaurants, menuItems as demoMenuItems } from "@/data/restaurants";

interface GooglePlacePhoto {
  name: string;
  widthPx: number;
  heightPx: number;
  authorAttributions?: Array<{
    displayName: string;
    uri?: string;
    photoUri?: string;
  }>;
}

interface GooglePlaceItem {
  id: string;
  displayName?: { text: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  currentOpeningHours?: {
    openNow?: boolean;
  };
  businessStatus?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  photos?: GooglePlacePhoto[];
  primaryType?: string;
  types?: string[];
}

interface GooglePlacesSearchResponse {
  places?: GooglePlaceItem[];
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

export interface SearchOptions {
  query?: string;
  city?: string;
  category?: string;
  limit?: number;
}

export interface SearchResult {
  restaurants: Restaurant[];
  source: ListingSource;
  isFallback: boolean;
  total: number;
  providerNotice?: string;
}

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; radiusMeters: number }> = {
  Chandigarh: { lat: 30.7333, lng: 76.7794, radiusMeters: 12000 },
  Mohali: { lat: 30.7046, lng: 76.7179, radiusMeters: 10000 },
  Panchkula: { lat: 30.6942, lng: 76.8606, radiusMeters: 10000 },
  Delhi: { lat: 28.6139, lng: 77.209, radiusMeters: 25000 },
};

// In-memory ephemeral query cache (TTL: 15 minutes) - complies with Google Maps Platform ToS (max 30 days)
interface CacheEntry {
  timestamp: number;
  data: Restaurant[];
}
const queryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 15 * 60 * 1000;

function getCached(key: string): Restaurant[] | null {
  const entry = queryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    queryCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key: string, data: Restaurant[]) {
  // Cap cache size to prevent memory leaks
  if (queryCache.size > 200) {
    const oldestKey = queryCache.keys().next().value;
    if (oldestKey) queryCache.delete(oldestKey);
  }
  queryCache.set(key, { timestamp: Date.now(), data });
}

function mapGoogleTypeToCategory(primaryType?: string, types?: string[]): {
  category: RestaurantCategory;
  cuisines: Cuisine[];
} {
  const allTypes = [primaryType ?? "", ...(types ?? [])].map((t) => t.toLowerCase());

  let category: RestaurantCategory = "Restaurant";
  if (allTypes.some((t) => t.includes("cafe") || t.includes("coffee"))) {
    category = "Cafe";
  } else if (allTypes.some((t) => t.includes("fast_food") || t.includes("sandwich") || t.includes("burger"))) {
    category = "Fast Food";
  } else if (allTypes.some((t) => t.includes("bakery"))) {
    category = "Bakery";
  } else if (allTypes.some((t) => t.includes("dessert") || t.includes("ice_cream"))) {
    category = "Dessert";
  }

  const cuisines: Cuisine[] = [];
  if (allTypes.some((t) => t.includes("cafe") || t.includes("coffee"))) cuisines.push("Cafe");
  if (allTypes.some((t) => t.includes("pizza"))) cuisines.push("Pizza");
  if (allTypes.some((t) => t.includes("burger"))) cuisines.push("Burgers");
  if (allTypes.some((t) => t.includes("chinese") || t.includes("asian"))) cuisines.push("Chinese");
  if (allTypes.some((t) => t.includes("indian"))) cuisines.push("Indian");
  if (allTypes.some((t) => t.includes("italian"))) cuisines.push("Italian");
  if (allTypes.some((t) => t.includes("bakery") || t.includes("dessert"))) cuisines.push("Desserts");
  if (cuisines.length === 0) cuisines.push("Indian");

  return { category, cuisines };
}

function calculateApproxDistance(
  coord1: { lat: number; lng: number },
  coord2: { lat: number; lng: number }
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Normalizes a Google Places API (New) item into the Khao Hatke Restaurant interface.
 * Strictly avoids fabricating menu items, delivery prices, or fake discounts.
 */
function normalizeGooglePlace(place: GooglePlaceItem, targetCity: string): Restaurant {
  const name = place.displayName?.text?.trim() || "Restaurant";
  const address = place.formattedAddress?.trim() || `${targetCity}, India`;
  // Genuine coordinates only; never fabricate coordinates
  const coords = place.location
    ? { lat: place.location.latitude, lng: place.location.longitude }
    : undefined;

  const cityCenter = CITY_COORDINATES[targetCity] ?? { lat: 30.7333, lng: 76.7794, radiusMeters: 10000 };
  const distanceKm = coords ? Math.max(0.1, calculateApproxDistance(cityCenter, coords)) : null;

  const { category, cuisines } = mapGoogleTypeToCategory(place.primaryType, place.types);

  // Photos: use our secure server-side photo proxy so API key is never exposed
  const photos = place.photos ?? [];
  const imageUrls = photos.map(
    (photo) => `/api/restaurants/photo?name=${encodeURIComponent(photo.name)}&maxWidthPx=1000`
  );
  const primaryImage =
    imageUrls[0] ||
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop";

  const photoAttributions: PhotoAttribution[] = [];
  photos.forEach((p) => {
    p.authorAttributions?.forEach((attr) => {
      if (attr.displayName && !photoAttributions.some((a) => a.name === attr.displayName)) {
        photoAttributions.push({ name: attr.displayName, uri: attr.uri });
      }
    });
  });

  const openingHours =
    place.regularOpeningHours?.weekdayDescriptions?.[0] ||
    (place.currentOpeningHours?.openNow !== undefined
      ? place.currentOpeningHours.openNow
        ? "Open today"
        : "Closed now"
      : "Hours unlisted");

  const slug = `gp_${place.id}`;

  return {
    id: `gp_${place.id}`,
    slug,
    name,
    description: `${name} is an active dining spot in ${address}. Listing information provided by Google Places.`,
    image: primaryImage,
    images: imageUrls.length > 0 ? imageUrls : [primaryImage],
    city: targetCity,
    address,
    category,
    cuisines,
    tags: ["Friends"],
    features: ["Dine-in"],
    rating: place.rating ?? 0,
    reviewCount: place.userRatingCount ?? 0,
    priceForTwo: null, // Google Places does not supply exact INR meal costs; do not invent
    distanceKm,
    openNow: place.currentOpeningHours?.openNow ?? false,
    openingHours,
    isVeg: false,
    bestPrice: null, // Unknown/unconnected delivery price; do not use numeric zero
    listedPrice: null, // Unknown/unconnected delivery price; do not use numeric zero
    // Explicit provenance tags:
    listingSource: "google_places",
    pricingSource: "not_connected", // No partner delivery pricing connected; never invent prices
    reviewsSource: "google_reviews", // Ratings and reviews from public Google Places directory
    lastUpdated: new Date().toISOString().split("T")[0],
    coordinates: coords,
    phoneNumber: place.nationalPhoneNumber,
    websiteUri: place.websiteUri,
    googlePlaceId: place.id,
    photoAttributions: photoAttributions.length > 0 ? photoAttributions : undefined,
    businessStatus: place.businessStatus,
  };
}

/**
 * Searches places using Google Places API (New) if the API key is configured.
 * Otherwise, cleanly falls back to curated demonstration data.
 */
export async function searchRestaurantsWithProvider(options: SearchOptions = {}): Promise<SearchResult> {
  const { query = "", city = "Chandigarh", category, limit = 20 } = options;
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();

  // If no API key configured, use curated demo data with clear demo labels
  if (!apiKey) {
    let filtered = demoRestaurants;

    if (city) {
      const cityLower = city.toLowerCase();
      const cityMatches = filtered.filter((r) => r.city.toLowerCase() === cityLower);
      if (cityMatches.length > 0) {
        filtered = cityMatches;
      }
    }

    if (query) {
      const q = query.toLowerCase().trim();
      const matchRestaurant = (r: Restaurant) => {
        const dishes = demoMenuItems.filter((m) => m.restaurantId === r.id);
        const haystacks = [
          r.name,
          r.category,
          r.description,
          r.city,
          r.address,
          ...r.cuisines,
          ...r.tags,
          ...r.features,
          ...dishes.map((m) => m.name),
          ...dishes.map((m) => m.description ?? ""),
          ...dishes.map((m) => m.category ?? ""),
        ];
        if (haystacks.some((h) => h.toLowerCase().includes(q))) return true;
        const words = q.split(/\s+/).filter((w) => w.length > 2 && !["the", "and", "under", "near", "with", "for"].includes(w));
        if (words.length > 1) {
          return words.some((w) => haystacks.some((h) => h.toLowerCase().includes(w)));
        }
        return false;
      };

      const matchedInCity = filtered.filter(matchRestaurant);
      if (matchedInCity.length > 0) {
        filtered = matchedInCity;
      } else {
        // Fallback across all demonstration restaurants if not in current city subset
        const matchedAcrossAll = demoRestaurants.filter(matchRestaurant);
        if (matchedAcrossAll.length > 0) {
          filtered = matchedAcrossAll;
        } else {
          filtered = [];
        }
      }
    }

    if (category) {
      const cat = category.toLowerCase();
      filtered = filtered.filter(
        (r) => r.category.toLowerCase() === cat || r.cuisines.some((c) => c.toLowerCase() === cat)
      );
    }

    return {
      restaurants: filtered.slice(0, limit),
      source: "curated_demo",
      isFallback: true,
      total: filtered.length,
      providerNotice: "Showing curated demonstration listings. Connect GOOGLE_PLACES_API_KEY for live places.",
    };
  }

  // Check in-memory cache
  const cacheKey = `${city}:${query}:${category ?? ""}:${limit}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return {
      restaurants: cached,
      source: "google_places",
      isFallback: false,
      total: cached.length,
    };
  }

  try {
    const cityConfig = CITY_COORDINATES[city] ?? CITY_COORDINATES["Chandigarh"];
    const textQuery = [query, category, "restaurant food", city].filter(Boolean).join(" ");

    // Using Google Places API (New) Text Search
    const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.regularOpeningHours,places.currentOpeningHours,places.businessStatus,places.websiteUri,places.nationalPhoneNumber,places.photos,places.primaryType,places.types",
      },
      body: JSON.stringify({
        textQuery,
        pageSize: Math.min(limit, 20),
        locationBias: {
          circle: {
            center: { latitude: cityConfig.lat, longitude: cityConfig.lng },
            radius: cityConfig.radiusMeters,
          },
        },
      }),
      // Next.js fetch caching
      cache: "no-store",
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[Places API] Google Places error (${response.status}): ${errText}`);
      // Fallback gracefully to demo data
      return {
        restaurants: demoRestaurants.filter((r) => r.city.toLowerCase() === city.toLowerCase()),
        source: "curated_demo",
        isFallback: true,
        total: demoRestaurants.length,
        providerNotice: "Google Places request failed. Displaying curated demonstration fallback.",
      };
    }

    const data: GooglePlacesSearchResponse = await response.json();
    const places = data.places ?? [];

    const normalized = places
      .filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY")
      .map((p) => normalizeGooglePlace(p, city));

    setCache(cacheKey, normalized);

    return {
      restaurants: normalized,
      source: "google_places",
      isFallback: false,
      total: normalized.length,
    };
  } catch (error) {
    console.error("[Places API] Failed to fetch places:", error);
    return {
      restaurants: demoRestaurants.filter((r) => r.city.toLowerCase() === city.toLowerCase()),
      source: "curated_demo",
      isFallback: true,
      total: demoRestaurants.length,
      providerNotice: "Network error connecting to places provider. Showing demonstration fallback.",
    };
  }
}

export async function getPlaceDetailsById(placeId: string, city = "Chandigarh"): Promise<Restaurant | undefined> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) return undefined;

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "id,displayName,formattedAddress,location,rating,userRatingCount,regularOpeningHours,currentOpeningHours,businessStatus,websiteUri,nationalPhoneNumber,photos,primaryType,types",
      },
      cache: "no-store",
    });

    if (!response.ok) return undefined;
    const place: GooglePlaceItem = await response.json();
    return normalizeGooglePlace(place, city);
  } catch (error) {
    console.error("[getPlaceDetailsById] Error:", error);
    return undefined;
  }
}

export async function getRestaurantByIdOrSlug(idOrSlug: string): Promise<Restaurant | undefined> {
  // First check static/demo restaurants
  const demoMatch = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demoMatch) return demoMatch;

  // Check if cached in ephemeral memory
  for (const entry of queryCache.values()) {
    const found = entry.data.find(
      (r) => r.id === idOrSlug || r.slug === idOrSlug || r.googlePlaceId === idOrSlug.replace("gp_", "")
    );
    if (found) return found;
  }

  // If it is a Google Place ID, fetch details
  const googlePlaceId = idOrSlug.startsWith("gp_") ? idOrSlug.replace("gp_", "") : idOrSlug;
  if (googlePlaceId.length > 10) {
    const livePlace = await getPlaceDetailsById(googlePlaceId);
    if (livePlace) return livePlace;
  }

  return undefined;
}
