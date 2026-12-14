import { getCollection, getRestaurantsCollection, isMongoConfigured, withTimeout } from "@/lib/mongodb";
import { restaurants as demoRestaurants } from "@/data/restaurants";
import { calculateHaversineDistance } from "@/lib/utils";
import type { OrderType, Restaurant, SortKey } from "@/types";

export interface RestaurantQueryOptions {
  query?: string;
  city?: string;
  category?: string;
  limit?: number;
  page?: number;
}

export interface DiscoveryQueryOptions {
  query?: string;
  city?: string;
  area?: string;
  categories?: string[];
  cuisines?: string[];
  priceBuckets?: string[];
  minRating?: number | null;
  maxDistanceKm?: number | null;
  serviceModes?: OrderType[];
  openNow?: boolean;
  offersOnly?: boolean;
  vegOnly?: boolean;
  features?: string[];
  tags?: string[];
  sort?: SortKey | "relevance";
  userLocation?: { lat: number; lng: number } | null;
  page?: number;
  limit?: number;
}

export interface DiscoveryResult {
  restaurants: Restaurant[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets: {
    areas: string[];
    cuisines: string[];
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
}

function shouldAllowDemoFallback(): boolean {
  return !isMongoConfigured() || process.env.NODE_ENV !== "production";
}

function cleanDoc(doc: Record<string, unknown>): Restaurant {
  const { _id, ...rest } = doc;
  return {
    ...(rest as unknown as Restaurant),
    id: (rest.id as string) || String(_id),
  };
}

function sanitizeRestaurantUpdates(updates: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  const stringFields = [
    "name",
    "description",
    "image",
    "city",
    "address",
    "locality",
    "state",
    "postalCode",
    "category",
    "openingHours",
    "contactPhone",
    "phoneNumber",
    "websiteUri",
    "directionsUrl",
    "offer",
  ] as const;

  for (const field of stringFields) {
    if (typeof updates[field] === "string") {
      sanitized[field] = updates[field].trim();
    }
  }

  if (typeof sanitized.contactPhone === "string" && sanitized.contactPhone) {
    sanitized.phoneNumber = sanitized.contactPhone;
  }

  const stringArrayFields = ["images", "cuisines", "tags", "features"] as const;
  for (const field of stringArrayFields) {
    if (Array.isArray(updates[field])) {
      sanitized[field] = (updates[field] as unknown[])
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim());
    }
  }

  if (typeof updates.priceForTwo === "number" && Number.isFinite(updates.priceForTwo) && updates.priceForTwo >= 0) {
    sanitized.priceForTwo = updates.priceForTwo;
  }

  if (typeof updates.rating === "number" && Number.isFinite(updates.rating)) {
    sanitized.rating = Math.min(Math.max(updates.rating, 0), 5);
  }

  if (typeof updates.isVeg === "boolean") sanitized.isVeg = updates.isVeg;
  if (typeof updates.openNow === "boolean") sanitized.openNow = updates.openNow;
  if (typeof updates.published === "boolean") sanitized.published = updates.published;
  if (typeof updates.active === "boolean") sanitized.active = updates.active;

  if (updates.coordinates && typeof updates.coordinates === "object") {
    const coords = updates.coordinates as { lat?: unknown; lng?: unknown };
    if (
      typeof coords.lat === "number" &&
      typeof coords.lng === "number" &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng)
    ) {
      sanitized.coordinates = { lat: coords.lat, lng: coords.lng };
    }
  }

  if (updates.dietary && typeof updates.dietary === "object") {
    const d = updates.dietary as { isVeg?: unknown; isVegan?: unknown };
    sanitized.dietary = {
      isVeg: Boolean(d.isVeg),
      isVegan: Boolean(d.isVegan),
    };
  }

  if (updates.serviceModes && typeof updates.serviceModes === "object") {
    const s = updates.serviceModes as { dineIn?: unknown; takeaway?: unknown; delivery?: unknown };
    sanitized.serviceModes = {
      dineIn: Boolean(s.dineIn),
      takeaway: Boolean(s.takeaway),
      delivery: Boolean(s.delivery),
    };
  }

  return sanitized;
}

/**
 * Fetches published and active restaurants from MongoDB Atlas / Local MongoDB.
 * In development (or when MongoDB is unconfigured), falls back to curated demo data.
 */
export async function findPublishedRestaurants(
  options: RestaurantQueryOptions = {}
): Promise<Restaurant[]> {
  const { query = "", city = "", category, limit = 50, page = 1 } = options;
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safePage = Math.max(page, 1);
  const skip = (safePage - 1) * safeLimit;

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 4000);

      const mongoFilter: Record<string, unknown> = {
        published: { $ne: false },
        active: { $ne: false },
      };

      if (city && city.toLowerCase() !== "all") {
        mongoFilter.city = { $regex: new RegExp(`^${escapeRegex(city.trim())}$`, "i") };
      }

      if (category) {
        const escapedCat = escapeRegex(category.trim());
        mongoFilter.$or = [
          { category: { $regex: new RegExp(`^${escapedCat}$`, "i") } },
          { cuisines: { $elemMatch: { $regex: new RegExp(`^${escapedCat}$`, "i") } } },
        ];
      }

      if (query.trim()) {
        const q = escapeRegex(query.trim());
        const regex = { $regex: new RegExp(q, "i") };
        const queryOr = [
          { name: regex },
          { description: regex },
          { address: regex },
          { locality: regex },
          { category: regex },
          { cuisines: { $elemMatch: regex } },
        ];

        if (mongoFilter.$or) {
          mongoFilter.$and = [{ $or: mongoFilter.$or }, { $or: queryOr }];
          delete mongoFilter.$or;
        } else {
          mongoFilter.$or = queryOr;
        }
      }

      const docs = await collection
        .find(mongoFilter)
        .sort({ rating: -1, createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .toArray();

      if (docs.length > 0 || !shouldAllowDemoFallback()) {
        return docs.map((doc) => cleanDoc(doc as unknown as Record<string, unknown>));
      }
    } catch (error) {
      console.error("[MongoDB] findPublishedRestaurants failed:", (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  // Demo fallback (only when unconfigured or non-production)
  let fallback = demoRestaurants.map((r) => ({
    ...r,
    published: r.published ?? true,
    active: r.active ?? true,
  }));

  if (city && city.toLowerCase() !== "all") {
    fallback = fallback.filter((r) => r.city.toLowerCase() === city.toLowerCase());
  }

  if (category) {
    const cat = category.toLowerCase();
    fallback = fallback.filter(
      (r) => r.category.toLowerCase() === cat || r.cuisines.some((c) => c.toLowerCase() === cat)
    );
  }

  if (query.trim()) {
    const q = query.trim().toLowerCase();
    fallback = fallback.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.address?.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.cuisines.some((c) => c.toLowerCase().includes(q))
    );
  }

  return fallback.slice(0, limit);
}

const STOP_WORDS = new Set(["the", "and", "under", "near", "with", "for", "in", "at", "of", "to"]);

function tokenizeSearchQuery(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function matchesPriceBucketStrict(priceForTwo: number | null | undefined, bucket: string): boolean {
  if (typeof priceForTwo !== "number" || !Number.isFinite(priceForTwo) || priceForTwo <= 0) {
    return false;
  }
  switch (bucket) {
    case "under-300":
      return priceForTwo < 300;
    case "300-500":
      return priceForTwo >= 300 && priceForTwo <= 500;
    case "500-1000":
      return priceForTwo > 500 && priceForTwo <= 1000;
    case "1000-plus":
      return priceForTwo > 1000;
    default:
      return true;
  }
}

function getSupportedChannels(
  r: Restaurant,
  pcChannels: Set<OrderType> | undefined
): Set<OrderType> {
  const supported = new Set<OrderType>();

  if (r.serviceModes) {
    if (r.serviceModes.dineIn) supported.add("dine-in");
    if (r.serviceModes.takeaway) supported.add("takeaway");
    if (r.serviceModes.delivery) supported.add("delivery");
  }

  if (Array.isArray(r.features)) {
    if (r.features.some((f) => f.toLowerCase() === "dine-in")) supported.add("dine-in");
    if (r.features.some((f) => f.toLowerCase() === "delivery")) supported.add("delivery");
  }

  if (pcChannels) {
    pcChannels.forEach((ch) => supported.add(ch));
  }

  return supported;
}

function computeRelevanceScore(
  r: Restaurant,
  rawQuery: string,
  tokens: string[],
  matchedDishNames: string[]
): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  let score = 0;
  const nameLower = (r.name || "").toLowerCase();
  const categoryLower = (r.category || "").toLowerCase();
  const cuisinesLower = (r.cuisines || []).map((c) => c.toLowerCase());
  const locationParts = [r.locality || "", r.address || "", r.city || ""].map((s) => s.toLowerCase());
  const descLower = (r.description || "").toLowerCase();
  const metaLower = [...(r.tags || []), ...(r.features || [])].map((s) => s.toLowerCase());

  if (nameLower === q) score += 150;
  else if (nameLower.startsWith(q)) score += 100;
  else if (nameLower.includes(q)) score += 65;

  if (categoryLower === q || cuisinesLower.some((c) => c === q)) score += 50;
  else if (categoryLower.includes(q) || cuisinesLower.some((c) => c.includes(q))) score += 35;

  if (matchedDishNames.length > 0) {
    const exactDish = matchedDishNames.some((d) => d.toLowerCase() === q || d.toLowerCase().startsWith(q));
    score += exactDish ? 45 : 30;
  }

  if (locationParts.some((loc) => loc.includes(q))) score += 25;
  if (descLower.includes(q) || metaLower.some((m) => m.includes(q))) score += 12;

  if (tokens.length > 0) {
    const combined = [
      nameLower,
      categoryLower,
      ...cuisinesLower,
      ...locationParts,
      descLower,
      ...metaLower,
      ...matchedDishNames.map((d) => d.toLowerCase()),
    ].join(" ");
    let matchedCount = 0;
    for (const token of tokens) {
      if (combined.includes(token)) matchedCount += 1;
    }
    score += Math.round((matchedCount / tokens.length) * 20);
  }

  return score;
}

/**
 * Full MongoDB-backed Restaurant Discovery & Search Engine.
 * Supports dish-name matching via menu_items, multi-filter intersection,
 * honest distance calculation (only with valid coordinates & userLocation),
 * missing-value-safe sorting, and pagination.
 */
export async function discoverPublishedRestaurants(
  options: DiscoveryQueryOptions = {}
): Promise<DiscoveryResult> {
  const {
    query = "",
    city = "",
    area = "",
    categories = [],
    cuisines = [],
    priceBuckets = [],
    minRating = null,
    maxDistanceKm = null,
    serviceModes = [],
    openNow = false,
    offersOnly = false,
    vegOnly = false,
    features = [],
    tags = [],
    sort = "recommended",
    userLocation = null,
    page = 1,
    limit = 12,
  } = options;

  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const trimmedQuery = query.trim();
  const tokens = tokenizeSearchQuery(trimmedQuery);

  if (!isMongoConfigured()) {
    return {
      restaurants: [],
      total: 0,
      page: safePage,
      limit: safeLimit,
      totalPages: 0,
      facets: { areas: [], cuisines: [] },
    };
  }

  const collection = await withTimeout(getRestaurantsCollection(), 4000);

  // Base query: only published & active restaurants in MongoDB
  const baseFilter: Record<string, unknown> = {
    published: { $ne: false },
    active: { $ne: false },
  };

  if (city && city.toLowerCase() !== "all") {
    baseFilter.city = { $regex: new RegExp(`^${escapeRegex(city.trim())}$`, "i") };
  }

  // Fetch active published restaurants for the city scope + supporting collections in parallel
  const [rawDocs, menuDocs, dealDocs, pcDocs] = await Promise.all([
    collection.find(baseFilter).toArray(),
    trimmedQuery
      ? withTimeout(getCollection<Record<string, unknown>>("menu_items"), 3000)
          .then((col) => col.find({ isAvailable: { $ne: false } }).toArray())
          .catch(() => [])
      : Promise.resolve([]),
    offersOnly
      ? withTimeout(getCollection<Record<string, unknown>>("deals"), 3000)
          .then((col) =>
            col
              .find({
                published: { $ne: false },
                active: { $ne: false },
                archived: { $ne: true },
              })
              .toArray()
          )
          .catch(() => [])
      : Promise.resolve([]),
    serviceModes.length > 0
      ? withTimeout(getCollection<Record<string, unknown>>("price_comparisons"), 3000)
          .then((col) => col.find({}).toArray())
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  const allInCity = rawDocs.map((doc) => cleanDoc(doc as unknown as Record<string, unknown>));

  // Build facets from the city's published restaurants
  const areaSet = new Set<string>();
  const cuisineSet = new Set<string>();
  for (const r of allInCity) {
    if (r.locality && r.locality.trim()) {
      areaSet.add(r.locality.trim());
    } else if (r.address && r.address.includes(",")) {
      const firstPart = r.address.split(",")[0]?.trim();
      if (firstPart) areaSet.add(firstPart);
    }
    for (const c of r.cuisines || []) {
      if (c && c.trim()) cuisineSet.add(c.trim());
    }
  }

  // Index matching dishes by restaurantId from MongoDB menu_items
  const matchedDishesByRestaurant = new Map<string, string[]>();
  if (trimmedQuery && menuDocs.length > 0) {
    const qLower = trimmedQuery.toLowerCase();
    for (const item of menuDocs) {
      const restId = typeof item.restaurantId === "string" ? item.restaurantId : "";
      const dishName = typeof item.name === "string" ? item.name : "";
      if (!restId || !dishName) continue;

      const dishHaystack = [
        dishName,
        typeof item.description === "string" ? item.description : "",
        typeof item.category === "string" ? item.category : "",
        ...(Array.isArray(item.ingredients) ? item.ingredients.map(String) : []),
      ]
        .join(" ")
        .toLowerCase();

      const fullMatch = dishHaystack.includes(qLower);
      const tokenMatch = tokens.length > 0 && tokens.every((t) => dishHaystack.includes(t));
      if (fullMatch || tokenMatch) {
        const list = matchedDishesByRestaurant.get(restId) ?? [];
        list.push(dishName);
        matchedDishesByRestaurant.set(restId, list);
      }
    }
  }

  // Index active non-expired deals by restaurantId
  const nowMs = Date.now();
  const restaurantsWithDeals = new Set<string>();
  for (const d of dealDocs) {
    const restId = typeof d.restaurantId === "string" ? d.restaurantId : "";
    if (!restId) continue;
    const startsAt = typeof d.startsAt === "string" ? Date.parse(d.startsAt) : NaN;
    const expiresAt = typeof d.expiresAt === "string" ? Date.parse(d.expiresAt) : NaN;
    if (!Number.isNaN(startsAt) && startsAt > nowMs) continue;
    if (!Number.isNaN(expiresAt) && expiresAt <= nowMs) continue;
    restaurantsWithDeals.add(restId);
  }

  // Index available price_comparison channels by restaurantId
  const pcChannelsByRestaurant = new Map<string, Set<OrderType>>();
  for (const pc of pcDocs) {
    const restId = typeof pc.restaurantId === "string" ? pc.restaurantId : "";
    const rows = Array.isArray(pc.rows) ? pc.rows : [];
    if (!restId) continue;
    const set = pcChannelsByRestaurant.get(restId) ?? new Set<OrderType>();
    for (const row of rows as Array<{ orderType?: unknown; isAvailable?: unknown }>) {
      if (
        row &&
        row.isAvailable !== false &&
        (row.orderType === "dine-in" || row.orderType === "takeaway" || row.orderType === "delivery")
      ) {
        set.add(row.orderType);
      }
    }
    pcChannelsByRestaurant.set(restId, set);
  }

  // Filter, attach genuine distance (only when userLocation + coordinates exist), and score relevance
  const hasValidUserLocation =
    Boolean(userLocation) &&
    typeof userLocation?.lat === "number" &&
    typeof userLocation?.lng === "number" &&
    Number.isFinite(userLocation.lat) &&
    Number.isFinite(userLocation.lng);

  const scoredResults: Array<{ restaurant: Restaurant; relevance: number }> = [];

  for (const raw of allInCity) {
    const hasCoords =
      Boolean(raw.coordinates) &&
      typeof raw.coordinates?.lat === "number" &&
      typeof raw.coordinates?.lng === "number" &&
      Number.isFinite(raw.coordinates.lat) &&
      Number.isFinite(raw.coordinates.lng);

    const computedDistance =
      hasValidUserLocation && hasCoords && userLocation
        ? calculateHaversineDistance(userLocation, raw.coordinates!)
        : null;

    // Never expose static/unverified distanceKm when userLocation is absent
    const restaurant: Restaurant = {
      ...raw,
      distanceKm: computedDistance,
    };

    // 1. Search filter (name, cuisine, category, location/area, description, tags, features, or MongoDB menu dishes)
    let relevance = 0;
    if (trimmedQuery) {
      const qLower = trimmedQuery.toLowerCase();
      const matchedDishes = matchedDishesByRestaurant.get(restaurant.id) ?? [];
      const haystacks = [
        restaurant.name,
        restaurant.category,
        restaurant.description,
        restaurant.city,
        restaurant.locality ?? "",
        restaurant.address,
        ...(restaurant.cuisines || []),
        ...(restaurant.tags || []),
        ...(restaurant.features || []),
      ]
        .join(" ")
        .toLowerCase();

      const fullTextMatch = haystacks.includes(qLower);
      const multiTokenMatch =
        tokens.length > 0 &&
        tokens.every(
          (t) =>
            haystacks.includes(t) || matchedDishes.some((dishName) => dishName.toLowerCase().includes(t))
        );

      if (!fullTextMatch && !multiTokenMatch && matchedDishes.length === 0) {
        continue;
      }

      relevance = computeRelevanceScore(restaurant, trimmedQuery, tokens, matchedDishes);
    }

    // 2. Area / locality filter
    if (area.trim()) {
      const areaLower = area.trim().toLowerCase();
      const locMatch =
        (restaurant.locality || "").toLowerCase().includes(areaLower) ||
        (restaurant.address || "").toLowerCase().includes(areaLower);
      if (!locMatch) continue;
    }

    // 3. Category filter
    if (
      categories.length > 0 &&
      !categories.some((cat) => cat.toLowerCase() === (restaurant.category || "").toLowerCase())
    ) {
      continue;
    }

    // 4. Cuisine filter
    if (
      cuisines.length > 0 &&
      !(restaurant.cuisines || []).some((c) =>
        cuisines.some((fc) => fc.toLowerCase() === c.toLowerCase())
      )
    ) {
      continue;
    }

    // 5. Budget / Price for two filter (missing/zero never match)
    if (
      priceBuckets.length > 0 &&
      !priceBuckets.some((b) => matchesPriceBucketStrict(restaurant.priceForTwo, b))
    ) {
      continue;
    }

    // 6. Minimum rating filter (missing/zero never match)
    if (
      minRating !== null &&
      minRating > 0 &&
      (typeof restaurant.rating !== "number" || !Number.isFinite(restaurant.rating) || restaurant.rating < minRating)
    ) {
      continue;
    }

    // 7. Distance filter (only active when userLocation is available; missing coords excluded)
    if (maxDistanceKm !== null && maxDistanceKm > 0 && hasValidUserLocation) {
      if (computedDistance === null || computedDistance > maxDistanceKm) {
        continue;
      }
    }

    // 8. Dining channel filter (dine-in, takeaway, delivery)
    if (serviceModes.length > 0) {
      const supported = getSupportedChannels(restaurant, pcChannelsByRestaurant.get(restaurant.id));
      if (!serviceModes.every((mode) => supported.has(mode))) {
        continue;
      }
    }

    // 9. Boolean & attribute filters
    if (openNow && !restaurant.openNow) continue;
    if (offersOnly && !restaurant.offer && !restaurantsWithDeals.has(restaurant.id)) continue;
    if (vegOnly && !restaurant.isVeg && !restaurant.dietary?.isVeg) continue;

    if (
      features.length > 0 &&
      !features.every((f) =>
        (restaurant.features || []).some((rf) => rf.toLowerCase() === f.toLowerCase())
      )
    ) {
      continue;
    }

    if (
      tags.length > 0 &&
      !tags.some((t) => (restaurant.tags || []).some((rt) => rt.toLowerCase() === t.toLowerCase()))
    ) {
      continue;
    }

    scoredResults.push({ restaurant, relevance });
  }

  // Sort results safely without treating missing values as zero
  scoredResults.sort((a, b) => {
    const ra = a.restaurant;
    const rb = b.restaurant;

    switch (sort) {
      case "lowest-price": {
        const pa =
          typeof ra.bestPrice === "number" && Number.isFinite(ra.bestPrice) && ra.bestPrice > 0
            ? ra.bestPrice
            : typeof ra.priceForTwo === "number" && Number.isFinite(ra.priceForTwo) && ra.priceForTwo > 0
            ? ra.priceForTwo
            : Infinity;
        const pb =
          typeof rb.bestPrice === "number" && Number.isFinite(rb.bestPrice) && rb.bestPrice > 0
            ? rb.bestPrice
            : typeof rb.priceForTwo === "number" && Number.isFinite(rb.priceForTwo) && rb.priceForTwo > 0
            ? rb.priceForTwo
            : Infinity;
        return pa - pb;
      }
      case "highest-rated": {
        const rateA = typeof ra.rating === "number" && Number.isFinite(ra.rating) && ra.rating > 0 ? ra.rating : -1;
        const rateB = typeof rb.rating === "number" && Number.isFinite(rb.rating) && rb.rating > 0 ? rb.rating : -1;
        if (rateB !== rateA) return rateB - rateA;
        return (rb.reviewCount || 0) - (ra.reviewCount || 0);
      }
      case "most-popular": {
        const revA =
          typeof ra.reviewCount === "number" && Number.isFinite(ra.reviewCount) && ra.reviewCount > 0
            ? ra.reviewCount
            : -1;
        const revB =
          typeof rb.reviewCount === "number" && Number.isFinite(rb.reviewCount) && rb.reviewCount > 0
            ? rb.reviewCount
            : -1;
        return revB - revA;
      }
      case "nearest": {
        if (hasValidUserLocation) {
          const da = typeof ra.distanceKm === "number" && Number.isFinite(ra.distanceKm) ? ra.distanceKm : Infinity;
          const db = typeof rb.distanceKm === "number" && Number.isFinite(rb.distanceKm) ? rb.distanceKm : Infinity;
          if (da !== db) return da - db;
        }
        // Fallback if no location or tie: rating
        return (rb.rating || 0) - (ra.rating || 0);
      }
      case "best-deal": {
        const sa =
          typeof ra.listedPrice === "number" &&
          typeof ra.bestPrice === "number" &&
          ra.listedPrice > ra.bestPrice
            ? ra.listedPrice - ra.bestPrice
            : ra.offer
            ? 50
            : -1;
        const sb =
          typeof rb.listedPrice === "number" &&
          typeof rb.bestPrice === "number" &&
          rb.listedPrice > rb.bestPrice
            ? rb.listedPrice - rb.bestPrice
            : rb.offer
            ? 50
            : -1;
        return sb - sa;
      }
      case "relevance":
      case "recommended":
      default: {
        if (trimmedQuery && b.relevance !== a.relevance) {
          return b.relevance - a.relevance;
        }
        const scoreA =
          typeof ra.rating === "number" && ra.rating > 0
            ? ra.rating * Math.log10(Math.max(ra.reviewCount || 0, 0) + 10)
            : -1;
        const scoreB =
          typeof rb.rating === "number" && rb.rating > 0
            ? rb.rating * Math.log10(Math.max(rb.reviewCount || 0, 0) + 10)
            : -1;
        return scoreB - scoreA;
      }
    }
  });

  const total = scoredResults.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  const clampedPage = totalPages > 0 ? Math.min(safePage, totalPages) : 1;
  const start = (clampedPage - 1) * safeLimit;
  const paginated = scoredResults.slice(start, start + safeLimit).map((item) => item.restaurant);

  return {
    restaurants: paginated,
    total,
    page: clampedPage,
    limit: safeLimit,
    totalPages,
    facets: {
      areas: Array.from(areaSet).sort(),
      cuisines: Array.from(cuisineSet).sort(),
    },
  };
}

/**
 * Fetches autocomplete search suggestions from MongoDB restaurants and menu_items.
 */
export async function getDiscoverySuggestionsFromMongo(
  query: string,
  city = "",
  limit = 6
): Promise<string[]> {
  const q = query.trim().toLowerCase();
  if (!q || !isMongoConfigured()) return [];

  const collection = await withTimeout(getRestaurantsCollection(), 3000);
  const filter: Record<string, unknown> = {
    published: { $ne: false },
    active: { $ne: false },
  };
  if (city && city.toLowerCase() !== "all") {
    filter.city = { $regex: new RegExp(`^${escapeRegex(city.trim())}$`, "i") };
  }

  const restaurants = await collection.find(filter).toArray();
  const restaurantIds = restaurants.map((r) => r.id).filter(Boolean);

  const menuItems =
    restaurantIds.length > 0
      ? await withTimeout(getCollection<Record<string, unknown>>("menu_items"), 3000)
          .then((col) =>
            col
              .find({
                restaurantId: { $in: restaurantIds },
                isAvailable: { $ne: false },
              })
              .toArray()
          )
          .catch(() => [])
      : [];

  const seen = new Set<string>();
  const suggestions: string[] = [];

  function add(label: string) {
    if (suggestions.length >= limit) return;
    const clean = label.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key) || !key.includes(q)) return;
    seen.add(key);
    suggestions.push(clean);
  }

  for (const r of restaurants) add(r.name);
  for (const r of restaurants) {
    for (const c of r.cuisines || []) add(c);
    add(r.category);
    if (r.locality) add(r.locality);
  }
  for (const m of menuItems) {
    if (typeof m.name === "string") add(m.name);
  }

  return suggestions;
}

/**
 * Fetches a single published restaurant by id or slug from MongoDB or fallback.
 */
export async function findPublishedRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (!idOrSlug) return null;

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const doc = await collection.findOne({
        $or: [{ id: idOrSlug }, { slug: idOrSlug }],
        published: { $ne: false },
        active: { $ne: false },
      });

      if (doc) {
        return cleanDoc(doc as unknown as Record<string, unknown>);
      }
      if (!shouldAllowDemoFallback()) {
        return null;
      }
    } catch (error) {
      console.error(`[MongoDB] findPublishedRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demo) {
    return {
      ...demo,
      published: demo.published ?? true,
      active: demo.active ?? true,
    };
  }

  return null;
}

/**
 * Resolves multiple published restaurants by IDs or slugs.
 */
export async function findPublishedRestaurantsByIds(
  ids: string[]
): Promise<Restaurant[]> {
  if (!Array.isArray(ids) || ids.length === 0) return [];

  const found: Restaurant[] = [];
  const foundIdentifiers = new Set<string>();

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const docs = await collection
        .find({
          $or: [{ id: { $in: ids } }, { slug: { $in: ids } }],
          published: { $ne: false },
          active: { $ne: false },
        })
        .toArray();

      for (const doc of docs) {
        const item = cleanDoc(doc as unknown as Record<string, unknown>);
        found.push(item);
        foundIdentifiers.add(item.id);
        if (item.slug) foundIdentifiers.add(item.slug);
      }

      if (!shouldAllowDemoFallback()) {
        return found;
      }
    } catch (error) {
      console.error("[MongoDB] findPublishedRestaurantsByIds failed:", (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  // Fill in any IDs not found in MongoDB from demoRestaurants (dev/unconfigured only)
  for (const id of ids) {
    if (!foundIdentifiers.has(id)) {
      const demo = demoRestaurants.find((r) => r.id === id || r.slug === id);
      if (demo) {
        found.push({
          ...demo,
          published: demo.published ?? true,
          active: demo.active ?? true,
        });
        foundIdentifiers.add(demo.id);
      }
    }
  }

  return found;
}

/**
 * Admin: Fetches all restaurants from MongoDB (published, draft, inactive).
 * In development, merges unseeded demo records so the full directory can be managed.
 */
export async function getAllAdminRestaurants(): Promise<Restaurant[]> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 4000);
      const docs = await collection.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();
      const mongoRestaurants = docs.map((doc) => cleanDoc(doc as unknown as Record<string, unknown>));

      if (!shouldAllowDemoFallback()) {
        return mongoRestaurants;
      }

      const managedIds = new Set(
        mongoRestaurants.flatMap((r) => [r.id, r.slug].filter(Boolean))
      );

      const unseededDemos = demoRestaurants
        .filter((r) => !managedIds.has(r.id) && !managedIds.has(r.slug))
        .map((r) => ({
          ...r,
          published: r.published ?? true,
          active: r.active ?? true,
        }));

      return [...mongoRestaurants, ...unseededDemos];
    } catch (error) {
      console.error("[MongoDB] getAllAdminRestaurants query failed:", (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  return demoRestaurants.map((r) => ({
    ...r,
    published: r.published ?? true,
    active: r.active ?? true,
  }));
}

/**
 * Admin: Finds any restaurant by ID or slug (including drafts and inactive).
 */
export async function findAdminRestaurantByIdOrSlug(idOrSlug: string): Promise<Restaurant | null> {
  if (!idOrSlug) return null;

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const doc = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
      if (doc) {
        return cleanDoc(doc as unknown as Record<string, unknown>);
      }
      if (!shouldAllowDemoFallback()) {
        return null;
      }
    } catch (error) {
      console.error(`[MongoDB] findAdminRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demo) {
    return {
      ...demo,
      published: demo.published ?? true,
      active: demo.active ?? true,
    };
  }

  return null;
}

/**
 * Admin: Creates a new restaurant document in MongoDB.
 */
export async function createAdminRestaurant(restaurant: Restaurant): Promise<Restaurant> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const now = new Date().toISOString();

  const docToInsert: Restaurant = {
    ...restaurant,
    createdAt: restaurant.createdAt || now,
    updatedAt: now,
    lastUpdated: now.split("T")[0],
    published: restaurant.published !== undefined ? Boolean(restaurant.published) : true,
    active: restaurant.active !== undefined ? Boolean(restaurant.active) : true,
  };

  await collection.insertOne(docToInsert);
  return docToInsert;
}

/**
 * Admin: Updates an existing restaurant in MongoDB using a strict field allowlist.
 * If the restaurant originates from demo data in dev and has not been written to MongoDB yet,
 * it is automatically seeded into MongoDB with the requested updates applied.
 */
export async function updateAdminRestaurant(
  idOrSlug: string,
  updates: Partial<Restaurant>
): Promise<Restaurant | null> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const existing = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });

  const now = new Date().toISOString();
  const sanitized = sanitizeRestaurantUpdates(updates as Record<string, unknown>);

  const payloadToSet: Record<string, unknown> = {
    ...sanitized,
    updatedAt: now,
    lastUpdated: now.split("T")[0],
  };

  if (existing) {
    await collection.updateOne(
      { $or: [{ id: idOrSlug }, { slug: idOrSlug }] },
      { $set: payloadToSet }
    );
    const updated = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
    return updated ? cleanDoc(updated as unknown as Record<string, unknown>) : null;
  }

  if (shouldAllowDemoFallback()) {
    const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
    if (demo) {
      const newDoc: Restaurant = {
        ...demo,
        ...(payloadToSet as unknown as Partial<Restaurant>),
        id: demo.id,
        slug: demo.slug,
        createdAt: now,
        updatedAt: now,
        lastUpdated: now.split("T")[0],
        published: payloadToSet.published !== undefined ? Boolean(payloadToSet.published) : (demo.published ?? true),
        active: payloadToSet.active !== undefined ? Boolean(payloadToSet.active) : (demo.active ?? true),
      };
      await collection.insertOne(newDoc);
      return newDoc;
    }
  }

  return null;
}

/**
 * Admin: Deletes a restaurant from MongoDB.
 */
export async function deleteAdminRestaurant(idOrSlug: string): Promise<boolean> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const result = await collection.deleteOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });

  if (result.deletedCount > 0) {
    return true;
  }

  if (shouldAllowDemoFallback()) {
    const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
    if (demo) {
      const now = new Date().toISOString();
      await collection.insertOne({
        ...demo,
        published: false,
        active: false,
        createdAt: now,
        updatedAt: now,
      });
      return true;
    }
  }

  return false;
}
