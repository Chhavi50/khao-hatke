import type { Cuisine, Feature, PerfectFor, Restaurant, RestaurantCategory, RestaurantFilters, SortKey } from "@/types";
import { emptyFilters } from "@/types";
import { getMenuItems } from "@/lib/data";

/** Returns true if the restaurant's price-for-two falls in the given bucket. Unknown/null prices never match numeric price filters. */
function matchesPriceBucket(priceForTwo: number | null | undefined, bucket: string): boolean {
  if (priceForTwo === null || priceForTwo === undefined || !Number.isFinite(priceForTwo) || priceForTwo <= 0) {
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

export const PRICE_BUCKETS = [
  { key: "under-300", label: "Under ₹300" },
  { key: "300-500", label: "₹300–₹500" },
  { key: "500-1000", label: "₹500–₹1000" },
  { key: "1000-plus", label: "₹1000+" },
];

export const RATING_OPTIONS = [4.5, 4.0, 3.5];

export const DISTANCE_OPTIONS = [
  { key: 1, label: "Under 1 km" },
  { key: 3, label: "Under 3 km" },
  { key: 5, label: "Under 5 km" },
  { key: 10, label: "Under 10 km" },
];

export const SERVICE_MODE_OPTIONS: { key: "dine-in" | "takeaway" | "delivery"; label: string }[] = [
  { key: "dine-in", label: "Dine-in" },
  { key: "takeaway", label: "Takeaway" },
  { key: "delivery", label: "Delivery" },
];

export const MAX_SEARCH_LENGTH = 80;

/** Empty search is valid (show everything). Non-empty queries need a letter. */
export function validateSearchQuery(query: string): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_SEARCH_LENGTH) {
    return "Search is too long. Keep it under 80 characters.";
  }
  if (!/[a-zA-Z]/.test(trimmed)) {
    return "Enter a dish, cuisine, or restaurant name.";
  }
  return null;
}

export type ActiveFilterChip = {
  id: string;
  label: string;
};

export function getActiveFilterChips(filters: RestaurantFilters): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  filters.categories.forEach((c) => chips.push({ id: `category:${c}`, label: c }));
  filters.cuisines.forEach((c) => chips.push({ id: `cuisine:${c}`, label: c }));
  filters.priceBuckets.forEach((key) => {
    const bucket = PRICE_BUCKETS.find((b) => b.key === key);
    chips.push({ id: `price:${key}`, label: bucket?.label ?? key });
  });
  if (filters.minRating !== null) {
    chips.push({ id: "rating", label: `${filters.minRating.toFixed(1)}+ ⭐` });
  }
  if (filters.maxDistanceKm !== null) {
    const option = DISTANCE_OPTIONS.find((d) => d.key === filters.maxDistanceKm);
    chips.push({ id: "distance", label: option?.label ?? `Under ${filters.maxDistanceKm} km` });
  }
  filters.serviceModes?.forEach((mode) => {
    const opt = SERVICE_MODE_OPTIONS.find((m) => m.key === mode);
    chips.push({ id: `mode:${mode}`, label: opt?.label ?? mode });
  });
  if (filters.area?.trim()) {
    chips.push({ id: "area", label: `Area: ${filters.area.trim()}` });
  }
  if (filters.openNow) chips.push({ id: "openNow", label: "Open Now" });
  if (filters.offersOnly) chips.push({ id: "offersOnly", label: "Deals Available" });
  if (filters.vegOnly) chips.push({ id: "vegOnly", label: "Vegetarian" });
  filters.features.forEach((f) => chips.push({ id: `feature:${f}`, label: f }));
  filters.tags?.forEach((t) => chips.push({ id: `tag:${t}`, label: t }));

  return chips;
}

export function removeFilterChip(filters: RestaurantFilters, chipId: string): RestaurantFilters {
  const [group, ...rest] = chipId.split(":");
  const value = rest.join(":");

  switch (group) {
    case "category":
      return { ...filters, categories: filters.categories.filter((c) => c !== value) };
    case "cuisine":
      return { ...filters, cuisines: filters.cuisines.filter((c) => c !== value) };
    case "price":
      return { ...filters, priceBuckets: filters.priceBuckets.filter((b) => b !== value) };
    case "feature":
      return { ...filters, features: filters.features.filter((f) => f !== value) };
    case "tag":
      return { ...filters, tags: (filters.tags ?? []).filter((t) => t !== value) };
    case "rating":
      return { ...filters, minRating: null };
    case "distance":
      return { ...filters, maxDistanceKm: null };
    case "mode":
      return {
        ...filters,
        serviceModes: (filters.serviceModes ?? []).filter((m) => m !== value),
      };
    case "area":
      return { ...filters, area: "" };
    case "openNow":
      return { ...filters, openNow: false };
    case "offersOnly":
      return { ...filters, offersOnly: false };
    case "vegOnly":
      return { ...filters, vegOnly: false };
    default:
      return filters;
  }
}

const CATEGORY_QUERY_MAP: Record<string, { categories?: RestaurantCategory[]; cuisines?: Cuisine[] }> = {
  cafe: { categories: ["Cafe"] },
  cafes: { categories: ["Cafe"] },
  pizza: { cuisines: ["Pizza"] },
  burgers: { cuisines: ["Burgers"] },
  burger: { cuisines: ["Burgers"] },
  chinese: { cuisines: ["Chinese"] },
  indian: { cuisines: ["Indian"] },
  desserts: { cuisines: ["Desserts"] },
  dessert: { categories: ["Dessert"], cuisines: ["Desserts"] },
  healthy: { cuisines: ["Healthy"] },
  breakfast: { cuisines: ["Breakfast"] },
  italian: { cuisines: ["Italian"] },
  continental: { cuisines: ["Continental"] },
  "fast-food": { categories: ["Fast Food"] },
  fastfood: { categories: ["Fast Food"] },
  bakery: { categories: ["Bakery"] },
  restaurant: { categories: ["Restaurant"] },
};

export const TAG_QUERY_MAP: Record<string, PerfectFor> = {
  study: "Study",
  work: "Work",
  date: "Date",
  dates: "Date",
  friends: "Friends",
  friend: "Friends",
  celebration: "Celebrations",
  celebrations: "Celebrations",
  party: "Celebrations",
  late: "Late Night",
  "late-night": "Late Night",
  latenight: "Late Night",
};

/** Parses all query parameters into complete discovery state */
export function parseDiscoveryStateFromUrl(params: URLSearchParams): {
  query: string;
  city: string;
  sortKey: SortKey;
  filters: RestaurantFilters;
} {
  const query = params.get("q") ?? "";
  const city = params.get("city") ?? "Chandigarh";

  const rawSort = params.get("sort") as SortKey | null;
  const validSortKeys: SortKey[] = ["recommended", "best-deal", "lowest-price", "highest-rated", "nearest", "most-popular"];
  const sortKey: SortKey = rawSort && validSortKeys.includes(rawSort) ? rawSort : "recommended";

  const filters: RestaurantFilters = { ...emptyFilters };

  // Parse categories & cuisines from category parameter
  const categoryParam = params.get("category");
  if (categoryParam) {
    categoryParam.split(",").forEach((cat) => {
      const clean = cat.trim().toLowerCase();
      const mapped = CATEGORY_QUERY_MAP[clean];
      if (mapped) {
        if (mapped.categories) filters.categories.push(...mapped.categories);
        if (mapped.cuisines) filters.cuisines.push(...mapped.cuisines);
      }
    });
  }

  // Parse direct cuisines parameter
  const cuisineParam = params.get("cuisine");
  if (cuisineParam) {
    cuisineParam.split(",").forEach((c) => {
      const trimmed = c.trim();
      if (trimmed && !filters.cuisines.includes(trimmed as Cuisine)) {
        filters.cuisines.push(trimmed as Cuisine);
      }
    });
  }

  // Parse tags parameter (e.g. from homepage Perfect For cards)
  const tagParam = params.get("tag");
  if (tagParam) {
    tagParam.split(",").forEach((t) => {
      const clean = t.trim().toLowerCase();
      const mappedTag = TAG_QUERY_MAP[clean];
      if (mappedTag && !filters.tags?.includes(mappedTag)) {
        filters.tags = [...(filters.tags ?? []), mappedTag];
      }
    });
  }

  // Parse price buckets
  const priceParam = params.get("price");
  if (priceParam) {
    priceParam.split(",").forEach((p) => {
      const trimmed = p.trim();
      if (trimmed && !filters.priceBuckets.includes(trimmed)) {
        filters.priceBuckets.push(trimmed);
      }
    });
  }

  // Parse numeric rating
  const ratingParam = params.get("rating");
  if (ratingParam) {
    const parsed = parseFloat(ratingParam);
    if (!Number.isNaN(parsed) && parsed > 0) {
      filters.minRating = parsed;
    }
  }

  // Parse distance
  const distanceParam = params.get("distance");
  if (distanceParam) {
    const parsed = parseInt(distanceParam, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      filters.maxDistanceKm = parsed;
    }
  }

  // Parse dining channels (dine-in, takeaway, delivery)
  const modeParam = params.get("mode");
  if (modeParam) {
    modeParam.split(",").forEach((m) => {
      const clean = m.trim().toLowerCase();
      if (clean === "dine-in" || clean === "takeaway" || clean === "delivery") {
        if (!filters.serviceModes.includes(clean)) {
          filters.serviceModes.push(clean);
        }
      }
    });
  }

  // Parse area / locality
  const areaParam = params.get("area");
  if (areaParam && areaParam.trim()) {
    filters.area = areaParam.trim();
  }

  // Parse boolean toggles
  const vegParam = params.get("veg");
  if (vegParam === "true" || vegParam === "1") filters.vegOnly = true;

  const openParam = params.get("open");
  if (openParam === "true" || openParam === "1") filters.openNow = true;

  const dealsParam = params.get("deals");
  if (dealsParam === "true" || dealsParam === "1") filters.offersOnly = true;

  // Parse features
  const featureParam = params.get("feature");
  if (featureParam) {
    featureParam.split(",").forEach((f) => {
      const trimmed = f.trim() as Feature;
      if (trimmed && !filters.features.includes(trimmed)) {
        filters.features.push(trimmed);
      }
    });
  }

  // Deduplicate arrays
  filters.categories = Array.from(new Set(filters.categories));
  filters.cuisines = Array.from(new Set(filters.cuisines));
  filters.priceBuckets = Array.from(new Set(filters.priceBuckets));
  filters.features = Array.from(new Set(filters.features));
  if (filters.tags) filters.tags = Array.from(new Set(filters.tags));

  return { query, city, sortKey, filters };
}

/** Serializes all active filters, query, city, and sortKey into clean URL search parameters */
export function serializeDiscoveryStateToUrl(
  filters: RestaurantFilters,
  query: string,
  city: string,
  sortKey: SortKey
): string {
  const params = new URLSearchParams();

  if (query.trim()) params.set("q", query.trim());
  if (city && city !== "Chandigarh") params.set("city", city);
  if (sortKey && sortKey !== "recommended") params.set("sort", sortKey);

  if (filters.categories.length > 0) {
    params.set("category", filters.categories.map((c) => c.toLowerCase()).join(","));
  }
  if (filters.cuisines.length > 0) {
    params.set("cuisine", filters.cuisines.join(","));
  }
  if (filters.tags && filters.tags.length > 0) {
    params.set("tag", filters.tags.map((t) => t.toLowerCase().replace(/\s+/g, "-")).join(","));
  }
  if (filters.priceBuckets.length > 0) {
    params.set("price", filters.priceBuckets.join(","));
  }
  if (filters.minRating !== null) {
    params.set("rating", filters.minRating.toString());
  }
  if (filters.maxDistanceKm !== null) {
    params.set("distance", filters.maxDistanceKm.toString());
  }
  if (filters.serviceModes && filters.serviceModes.length > 0) {
    params.set("mode", filters.serviceModes.join(","));
  }
  if (filters.area && filters.area.trim()) {
    params.set("area", filters.area.trim());
  }
  if (filters.vegOnly) params.set("veg", "true");
  if (filters.openNow) params.set("open", "true");
  if (filters.offersOnly) params.set("deals", "true");
  if (filters.features.length > 0) {
    params.set("feature", filters.features.join(","));
  }

  const str = params.toString();
  return str ? `?${str}` : "";
}

/** Legacy wrapper for backward compatibility */
export function filtersFromCategoryParam(category: string | null): RestaurantFilters {
  if (!category) return emptyFilters;
  const dummy = new URLSearchParams();
  dummy.set("category", category);
  return parseDiscoveryStateFromUrl(dummy).filters;
}

export function getSearchSuggestions(list: Restaurant[], query: string, limit = 6): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const seen = new Set<string>();
  const suggestions: string[] = [];

  function add(label: string) {
    if (suggestions.length >= limit) return;
    const key = label.toLowerCase();
    if (seen.has(key) || !key.includes(q)) return;
    seen.add(key);
    suggestions.push(label);
  }

  for (const r of list) add(r.name);
  for (const r of list) {
    for (const c of r.cuisines) add(c);
    add(r.category);
  }
  for (const r of list) {
    for (const item of getMenuItems(r.id)) add(item.name);
  }

  return suggestions;
}

export function countActiveFilters(filters: RestaurantFilters): number {
  return getActiveFilterChips(filters).length;
}

export function searchRestaurants(list: Restaurant[], query: string): Restaurant[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;

  return list.filter((r) => {
    const dishes = getMenuItems(r.id);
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

    // Check multi-word queries
    const words = q.split(/\s+/).filter((w) => w.length > 2 && !["the", "and", "under", "near", "with", "for"].includes(w));
    if (words.length > 1) {
      return words.some((word) => haystacks.some((h) => h.toLowerCase().includes(word)));
    }

    return false;
  });
}

export function filterRestaurants(list: Restaurant[], filters: RestaurantFilters): Restaurant[] {
  return list.filter((r) => {
    if (filters.categories.length > 0 && !filters.categories.includes(r.category)) return false;

    if (
      filters.cuisines.length > 0 &&
      !r.cuisines.some((c) => filters.cuisines.includes(c))
    )
      return false;

    if (
      filters.priceBuckets.length > 0 &&
      !filters.priceBuckets.some((b) => matchesPriceBucket(r.priceForTwo, b))
    )
      return false;

    if (filters.minRating !== null && r.rating < filters.minRating) return false;

    if (
      filters.maxDistanceKm !== null &&
      (r.distanceKm === null || r.distanceKm === undefined || r.distanceKm > filters.maxDistanceKm)
    ) {
      return false;
    }

    if (filters.openNow && !r.openNow) return false;

    if (filters.offersOnly && !r.offer) return false;

    if (filters.vegOnly && !r.isVeg) return false;

    if (
      filters.features.length > 0 &&
      !filters.features.every((f) => r.features.includes(f))
    )
      return false;

    if (
      filters.tags &&
      filters.tags.length > 0 &&
      !filters.tags.some((t) => r.tags.includes(t))
    )
      return false;

    return true;
  });
}

export function sortRestaurants(list: Restaurant[], sortKey: SortKey): Restaurant[] {
  const sorted = [...list];

  switch (sortKey) {
    case "best-deal":
      return sorted.sort((a, b) => {
        const savingsA =
          a.listedPrice !== null && a.bestPrice !== null && a.listedPrice > a.bestPrice
            ? a.listedPrice - a.bestPrice
            : a.offer
            ? 50
            : -1;
        const savingsB =
          b.listedPrice !== null && b.bestPrice !== null && b.listedPrice > b.bestPrice
            ? b.listedPrice - b.bestPrice
            : b.offer
            ? 50
            : -1;
        return savingsB - savingsA;
      });
    case "lowest-price":
      return sorted.sort((a, b) => {
        const priceA =
          typeof a.bestPrice === "number" && a.bestPrice > 0
            ? a.bestPrice
            : typeof a.priceForTwo === "number" && a.priceForTwo > 0
            ? a.priceForTwo
            : Infinity;
        const priceB =
          typeof b.bestPrice === "number" && b.bestPrice > 0
            ? b.bestPrice
            : typeof b.priceForTwo === "number" && b.priceForTwo > 0
            ? b.priceForTwo
            : Infinity;
        return priceA - priceB;
      });
    case "highest-rated":
      return sorted.sort((a, b) => {
        const rA = typeof a.rating === "number" && a.rating > 0 ? a.rating : -1;
        const rB = typeof b.rating === "number" && b.rating > 0 ? b.rating : -1;
        return rB - rA;
      });
    case "nearest":
      return sorted.sort((a, b) => {
        const distA = typeof a.distanceKm === "number" && Number.isFinite(a.distanceKm) ? a.distanceKm : Infinity;
        const distB = typeof b.distanceKm === "number" && Number.isFinite(b.distanceKm) ? b.distanceKm : Infinity;
        return distA - distB;
      });
    case "most-popular":
      return sorted.sort((a, b) => {
        const revA = typeof a.reviewCount === "number" && a.reviewCount > 0 ? a.reviewCount : -1;
        const revB = typeof b.reviewCount === "number" && b.reviewCount > 0 ? b.reviewCount : -1;
        return revB - revA;
      });
    case "recommended":
    default:
      // Recommended = a light blend of rating and popularity.
      return sorted.sort((a, b) => {
        const sA = typeof a.rating === "number" && a.rating > 0 ? a.rating * Math.log10(Math.max(a.reviewCount || 0, 0) + 10) : -1;
        const sB = typeof b.rating === "number" && b.rating > 0 ? b.rating * Math.log10(Math.max(b.reviewCount || 0, 0) + 10) : -1;
        return sB - sA;
      });
  }
}
