import type { Cuisine, Restaurant, RestaurantCategory, RestaurantFilters, SortKey } from "@/types";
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
  if (filters.openNow) chips.push({ id: "openNow", label: "Open Now" });
  if (filters.offersOnly) chips.push({ id: "offersOnly", label: "Deals Available" });
  if (filters.vegOnly) chips.push({ id: "vegOnly", label: "Vegetarian" });
  filters.features.forEach((f) => chips.push({ id: `feature:${f}`, label: f }));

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
    case "rating":
      return { ...filters, minRating: null };
    case "distance":
      return { ...filters, maxDistanceKm: null };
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
  pizza: { cuisines: ["Pizza"] },
  burgers: { cuisines: ["Burgers"] },
  chinese: { cuisines: ["Chinese"] },
  indian: { cuisines: ["Indian"] },
  desserts: { cuisines: ["Desserts"] },
  healthy: { cuisines: ["Healthy"] },
  breakfast: { cuisines: ["Breakfast"] },
  italian: { cuisines: ["Italian"] },
  continental: { cuisines: ["Continental"] },
  "fast-food": { categories: ["Fast Food"] },
  fastfood: { categories: ["Fast Food"] },
  bakery: { categories: ["Bakery"] },
  restaurant: { categories: ["Restaurant"] },
};

/** Applies homepage links like `/restaurants?category=pizza`. */
export function filtersFromCategoryParam(category: string | null): RestaurantFilters {
  if (!category) return emptyFilters;
  const mapped = CATEGORY_QUERY_MAP[category.trim().toLowerCase()];
  if (!mapped) return emptyFilters;
  return {
    ...emptyFilters,
    categories: mapped.categories ?? [],
    cuisines: mapped.cuisines ?? [],
  };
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
            : -1;
        const savingsB =
          b.listedPrice !== null && b.bestPrice !== null && b.listedPrice > b.bestPrice
            ? b.listedPrice - b.bestPrice
            : -1;
        return savingsB - savingsA;
      });
    case "lowest-price":
      return sorted.sort((a, b) => {
        const priceA = a.bestPrice !== null && a.bestPrice > 0 ? a.bestPrice : Infinity;
        const priceB = b.bestPrice !== null && b.bestPrice > 0 ? b.bestPrice : Infinity;
        return priceA - priceB;
      });
    case "highest-rated":
      return sorted.sort((a, b) => b.rating - a.rating);
    case "nearest":
      return sorted.sort((a, b) => {
        const distA = a.distanceKm !== null && a.distanceKm !== undefined ? a.distanceKm : Infinity;
        const distB = b.distanceKm !== null && b.distanceKm !== undefined ? b.distanceKm : Infinity;
        return distA - distB;
      });
    case "most-popular":
      return sorted.sort((a, b) => b.reviewCount - a.reviewCount);
    case "recommended":
    default:
      // Recommended = a light blend of rating and popularity.
      return sorted.sort(
        (a, b) => b.rating * Math.log10(b.reviewCount + 10) - a.rating * Math.log10(a.reviewCount + 10)
      );
  }
}
