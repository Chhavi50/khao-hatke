import type { Restaurant, RestaurantFilters, SortKey } from "@/types";
import { getMenuItems } from "@/lib/data";

/** Returns true if the restaurant's price-for-two falls in the given bucket. */
function matchesPriceBucket(priceForTwo: number, bucket: string): boolean {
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

export function countActiveFilters(filters: RestaurantFilters): number {
  return (
    filters.categories.length +
    filters.cuisines.length +
    filters.priceBuckets.length +
    filters.features.length +
    (filters.minRating !== null ? 1 : 0) +
    (filters.maxDistanceKm !== null ? 1 : 0) +
    (filters.openNow ? 1 : 0) +
    (filters.offersOnly ? 1 : 0) +
    (filters.vegOnly ? 1 : 0)
  );
}

export function searchRestaurants(list: Restaurant[], query: string): Restaurant[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;

  return list.filter((r) => {
    const haystacks = [
      r.name,
      r.category,
      r.description,
      ...r.cuisines,
      ...r.tags,
      ...r.features,
      ...getMenuItems(r.id).map((m) => m.name),
    ];
    return haystacks.some((h) => h.toLowerCase().includes(q));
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

    if (filters.maxDistanceKm !== null && r.distanceKm > filters.maxDistanceKm) return false;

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
      return sorted.sort(
        (a, b) => b.listedPrice - b.bestPrice - (a.listedPrice - a.bestPrice)
      );
    case "lowest-price":
      return sorted.sort((a, b) => a.bestPrice - b.bestPrice);
    case "highest-rated":
      return sorted.sort((a, b) => b.rating - a.rating);
    case "nearest":
      return sorted.sort((a, b) => a.distanceKm - b.distanceKm);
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
