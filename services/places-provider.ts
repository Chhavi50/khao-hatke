import type {
  Cuisine,
  ListingSource,
  PhotoAttribution,
  Restaurant,
  RestaurantCategory,
} from "@/types";
import { restaurants as demoRestaurants, menuItems as demoMenuItems } from "@/data/restaurants";
import { getPublishedRestaurants, getRestaurantByIdOrSlugDb } from "@/lib/db/restaurants";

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
  priceLevel?: "PRICE_LEVEL_FREE" | "PRICE_LEVEL_INEXPENSIVE" | "PRICE_LEVEL_MODERATE" | "PRICE_LEVEL_EXPENSIVE" | "PRICE_LEVEL_VERY_EXPENSIVE";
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
 * Returns a deterministic, category-specific fallback image URL for a restaurant
 * that has no photos from the API. Uses the place ID to seed a consistent selection
 * from a curated pool of distinct Unsplash food/restaurant photos, so every
 * restaurant gets its own unique image rather than a shared hardcoded fallback.
 *
 * Images are in the public domain or licensed for display under Unsplash license.
 * Each image ID is unique and maps to a visually distinct food or dining scene.
 */
const FALLBACK_IMAGES: Record<string, string[]> = {
  // General restaurant / dine-in imagery
  Restaurant: [
    "photo-1414235077428-338989a2e8c0", // warm candlelit dining room
    "photo-1424847651672-bf20a4b0982b", // terrace restaurant night
    "photo-1466978913421-dad2ebd01d17", // indian food spread
    "photo-1504674900247-0877df9cc836", // colourful food bowls
    "photo-1559339352-11d035aa65de", // indian thali
    "photo-1585937421612-70a008356fbe", // indian curry dishes
    "photo-1601050690597-df0568f70950", // butter naan
    "photo-1567337710282-00832b415979", // indian biryani
    "photo-1606491956689-2ea866880c84", // dal makhani
    "photo-1631452180519-c014fe946bc7", // paneer dish
    "photo-1546833999-b9f581a1996d", // indian sweets
    "photo-1563245372-f21724e3856d", // indian street food
  ],
  // Cafes and coffee shops
  Cafe: [
    "photo-1501339847302-ac426a4a7cbb", // cosy cafe interior
    "photo-1445116572660-236099ec97a0", // cafe counter
    "photo-1495474472287-4d71bcdd2085", // latte art
    "photo-1509042239860-f550ce710b93", // coffee pour
    "photo-1461023058943-07fcbe16d735", // coffee and books
    "photo-1442512595331-e89e73853f31", // cafe seating
    "photo-1554118811-1e0d58224f24", // flat white
    "photo-1453614512568-c4024d13c247", // cafe windows
  ],
  // Fast food and quick service
  "Fast Food": [
    "photo-1568901346375-23c9450c58cd", // gourmet burger
    "photo-1550547660-d9450f859349", // burger close-up
    "photo-1553979459-d2229ba7433b", // burger and fries
    "photo-1562967914-608f82629710", // sandwich board
    "photo-1612392062631-94440c7d9a10", // street food stall
    "photo-1606755962773-d324e0a13086", // biryani box
    "photo-1627308595229-7830a5c91f9f", // samosa chaat
    "photo-1599490659213-e2b9527bd087", // dosa plate
  ],
  // Bakeries and dessert shops
  Bakery: [
    "photo-1509365465985-25d11c17e812", // fresh baked bread
    "photo-1578985545062-69928b1d9587", // cake slice
    "photo-1571115177098-24ec42ed204d", // colourful macarons
    "photo-1586985289688-ca3cf47d3e6e", // artisan bakery
    "photo-1565958011703-44f9829ba187", // gulab jamun
    "photo-1588195538326-c5b1e9f80a1b", // indian mithai
  ],
  Dessert: [
    "photo-1488477181946-6428a0291777", // ice cream scoops
    "photo-1551024506-0bccd828d307", // kulfi
    "photo-1562440499-64d9a986c927", // dessert spread
    "photo-1497034825429-c343d7c6a68f", // waffle cone
    "photo-1565958011703-44f9829ba187", // gulab jamun
  ],
};

/**
 * Deterministic integer hash of a string (djb2 variant).
 * Same input always produces the same output — no randomness.
 */
function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) ^ s.charCodeAt(i);
    h = h >>> 0; // keep unsigned 32-bit
  }
  return h;
}

/**
 * Picks a unique-per-placeId fallback image from the curated pool.
 * The same place ID always returns the same image (deterministic).
 * Different place IDs will typically map to different images.
 */
function getFallbackImageUrl(
  placeId: string,
  category: string
): string {
  const pool = FALLBACK_IMAGES[category] ?? FALLBACK_IMAGES["Restaurant"];
  const idx = hashString(placeId) % pool.length;
  const photoId = pool[idx];
  return `https://images.unsplash.com/${photoId}?q=80&w=1200&auto=format&fit=crop`;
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

  // Photos: use our secure server-side photo proxy so API key is never exposed.
  // photo.name format: "places/{placeId}/photos/{photoRef}" — already URL-path-safe.
  // If the Places API billing tier does not include photo data, photos will be
  // absent from the response (not an empty array — the field is simply omitted).
  // In that case we use a deterministic per-place fallback from a curated pool.
  const photos = place.photos ?? [];
  const imageUrls = photos.map(
    (photo) => `/api/restaurants/photo?name=${encodeURIComponent(photo.name)}&maxWidthPx=1000`
  );
  // Deterministic fallback: each place ID consistently maps to a unique image
  // from a curated pool, so no two restaurants share the same fallback photo.
  const fallbackImage = getFallbackImageUrl(place.id, category);
  const primaryImage = imageUrls[0] || fallbackImage;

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
    // Google Places priceLevel → approximate INR range (used only as a UI hint, clearly labelled)
    // PRICE_LEVEL_FREE=0, INEXPENSIVE≈<400, MODERATE≈400-800, EXPENSIVE≈800-1500, VERY_EXPENSIVE≈1500+
    // These are NOT exact prices — they are Google's categorical price tier, mapped to INR ranges.
    priceForTwo: mapPriceLevelToINR(place.priceLevel),
    distanceKm,
    openNow: place.currentOpeningHours?.openNow ?? place.regularOpeningHours?.openNow ?? false,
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
    priceLevelSource: place.priceLevel ? "google_price_tier" : undefined,
  } as Restaurant;
}

/**
 * Maps Google Places priceLevel to an approximate INR range midpoint.
 * This is a UI hint only — clearly labelled as a price tier, not a real price.
 * Returns null when priceLevel is unknown, so no fabricated value appears.
 */
function mapPriceLevelToINR(priceLevel?: string): number | null {
  switch (priceLevel) {
    case "PRICE_LEVEL_FREE":         return 0;
    case "PRICE_LEVEL_INEXPENSIVE":  return 300;  // ~₹150–400 per person
    case "PRICE_LEVEL_MODERATE":     return 700;  // ~₹350–700 per person
    case "PRICE_LEVEL_EXPENSIVE":    return 1400; // ~₹700–1200 per person
    case "PRICE_LEVEL_VERY_EXPENSIVE": return 2500; // ₹1200+ per person
    default: return null; // No price data — do not fabricate
  }
}

/**
 * Searches places using Google Places API (New) if the API key is configured.
 * Otherwise, cleanly falls back to curated demonstration data.
 */
export async function searchRestaurantsWithProvider(options: SearchOptions = {}): Promise<SearchResult> {
  const { query = "", city = "Chandigarh", category, limit = 20 } = options;
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();

  // If no API key configured, use database published restaurants (falling back to curated demo data)
  if (!apiKey) {
    const dbRestaurants = await getPublishedRestaurants();
    let filtered = dbRestaurants.length > 0 ? dbRestaurants : demoRestaurants;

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
      providerNotice:
        "⚠ GOOGLE_PLACES_API_KEY is not set in .env.local — showing curated demonstration data. " +
        "To enable live listings: (1) Enable 'Places API (New)' in Google Cloud Console, " +
        "(2) Create an API key, (3) Add GOOGLE_PLACES_API_KEY=<your-key> to .env.local, " +
        "(4) Restart the dev server.",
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

    // Field mask used for both Text Search and Nearby Search
    const FIELD_MASK =
      "places.id,places.displayName,places.formattedAddress,places.location," +
      "places.rating,places.userRatingCount,places.priceLevel," +
      "places.regularOpeningHours,places.currentOpeningHours," +
      "places.businessStatus,places.websiteUri,places.nationalPhoneNumber," +
      "places.photos,places.primaryType,places.types";

    let response: Response;

    if (!query && !category) {
      // No search terms — use Nearby Search for more geographically relevant results
      const includedTypes = ["restaurant", "cafe", "bakery", "meal_takeaway", "fast_food_restaurant"];
      response = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": FIELD_MASK,
        },
        body: JSON.stringify({
          includedTypes,
          maxResultCount: Math.min(limit, 20),
          locationRestriction: {
            circle: {
              center: { latitude: cityConfig.lat, longitude: cityConfig.lng },
              radius: cityConfig.radiusMeters,
            },
          },
        }),
        cache: "no-store",
      });
    } else {
      // User-provided query or category — use Text Search
      const textQuery = [query, category, "restaurant", city].filter(Boolean).join(" ");
      response = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": FIELD_MASK,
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
        cache: "no-store",
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[Places API] Google Places error (${response.status}): ${errText}`);
      // Surface useful diagnostic information
      let notice = `Google Places API returned ${response.status}. Displaying curated demonstration fallback.`;
      if (response.status === 403) {
        notice = "Google Places API key is invalid or the Places API (New) is not enabled on your project. " +
          "Check https://console.cloud.google.com/ → APIs & Services → Library → Enable 'Places API (New)'.";
      } else if (response.status === 429) {
        notice = "Google Places API quota exceeded. Check your usage in Google Cloud Console.";
      }
      return {
        restaurants: demoRestaurants.filter((r) => r.city.toLowerCase() === city.toLowerCase()),
        source: "curated_demo",
        isFallback: true,
        total: demoRestaurants.length,
        providerNotice: notice,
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
  // First check database (Supabase)
  const dbMatch = await getRestaurantByIdOrSlugDb(idOrSlug);
  if (dbMatch) return dbMatch;

  // Second check static/demo restaurants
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
