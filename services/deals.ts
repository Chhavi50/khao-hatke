import type { Deal, DealCategoryKey, Restaurant } from "@/types";

export const DEAL_CATEGORIES: { key: DealCategoryKey; label: string; emoji: string }[] = [
  { key: "all", label: "All Deals", emoji: "🔥" },
  { key: "food", label: "Food", emoji: "🍕" },
  { key: "cafes", label: "Cafes", emoji: "☕" },
  { key: "fast-food", label: "Fast Food", emoji: "🍔" },
  { key: "offers", label: "Offers", emoji: "🎁" },
  { key: "biggest-savings", label: "Biggest Savings", emoji: "💰" },
  { key: "popular", label: "Popular", emoji: "⭐" },
];

export function dealSavings(deal: Deal): number {
  if (
    typeof deal.originalPrice !== "number" ||
    !Number.isFinite(deal.originalPrice) ||
    typeof deal.currentPrice !== "number" ||
    !Number.isFinite(deal.currentPrice)
  ) {
    return 0;
  }
  return Math.max(0, deal.originalPrice - deal.currentPrice);
}

export function dealDiscountPercent(deal: Deal): number {
  if (
    typeof deal.originalPrice !== "number" ||
    !Number.isFinite(deal.originalPrice) ||
    deal.originalPrice <= 0
  ) {
    return 0;
  }
  const savings = dealSavings(deal);
  return Math.round((savings / deal.originalPrice) * 100);
}

export function isDealExpired(deal: Deal, now: Date = new Date()): boolean {
  if (!deal.expiresAt) return false;
  const expiryTime = new Date(deal.expiresAt).getTime();
  if (isNaN(expiryTime)) return false;
  return expiryTime < now.getTime();
}

/**
 * A simple, transparent "how good is this deal" score. It intentionally
 * favours real rupee savings while still rewarding restaurants that are
 * well-rated and well-reviewed, so a huge discount at a poorly-rated place
 * doesn't automatically outrank a modest discount at a great one.
 *
 *   valueScore = savings * 0.5 + ratingWeight * 0.3 + popularityWeight * 0.2
 *
 * ratingWeight scales the 0–5 rating up to a comparable 0–100 range.
 * popularityWeight uses a log scale so a restaurant with 1,000 reviews
 * doesn't completely drown out one with 300.
 */
export function dealValueScore(deal: Deal, restaurant: Restaurant): number {
  const savings = dealSavings(deal);
  const ratingWeight = (restaurant.rating ?? 0) * 20; // 0–100
  const popularityWeight = Math.log10((restaurant.reviewCount ?? 0) + 10) * 20; // ~40–75 for our data

  return savings * 0.5 + ratingWeight * 0.3 + popularityWeight * 0.2;
}

/** Filters deals by one of the horizontal category chips. */
export function filterDealsByCategory(
  deals: Deal[],
  restaurantsById: Map<string, Restaurant>,
  category: DealCategoryKey
): Deal[] {
  if (category === "all") return deals;

  return deals.filter((deal) => {
    const restaurant = restaurantsById.get(deal.restaurantId);
    if (!restaurant) return false;

    switch (category) {
      case "cafes":
        return restaurant.category === "Cafe";
      case "fast-food":
        return restaurant.category === "Fast Food";
      case "food":
        return restaurant.category !== "Cafe";
      case "offers":
        return Boolean(restaurant.offer);
      case "biggest-savings":
        return dealSavings(deal) >= 100;
      case "popular":
        return (restaurant.rating ?? 0) >= 4.4 || (restaurant.reviewCount ?? 0) >= 700;
      default:
        return true;
    }
  });
}

export function searchDeals(
  deals: Deal[],
  restaurantsById: Map<string, Restaurant>,
  query: string
): Deal[] {
  const q = query.trim().toLowerCase();
  if (!q) return deals;

  return deals.filter((deal) => {
    const restaurant = restaurantsById.get(deal.restaurantId);
    const haystacks = [
      deal.title,
      deal.platform,
      restaurant?.name ?? "",
      restaurant?.category ?? "",
      ...(restaurant?.cuisines ?? []),
    ];
    return haystacks.some((h) => h.toLowerCase().includes(q));
  });
}

export function sortByValueScore(deals: Deal[], restaurantsById: Map<string, Restaurant>): Deal[] {
  return [...deals].sort((a, b) => {
    const ra = restaurantsById.get(a.restaurantId);
    const rb = restaurantsById.get(b.restaurantId);
    if (!ra || !rb) return 0;
    return dealValueScore(b, rb) - dealValueScore(a, ra);
  });
}

export function sortBySavings(deals: Deal[]): Deal[] {
  return [...deals].sort((a, b) => dealSavings(b) - dealSavings(a));
}

export function sortByDiscount(deals: Deal[]): Deal[] {
  return [...deals].sort((a, b) => dealDiscountPercent(b) - dealDiscountPercent(a));
}

export function sortByPrice(deals: Deal[]): Deal[] {
  return [...deals].sort((a, b) => a.currentPrice - b.currentPrice);
}

export function sortByExpiry(deals: Deal[]): Deal[] {
  return [...deals].sort((a, b) => {
    const timeA = a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity;
    const timeB = b.expiresAt ? new Date(b.expiresAt).getTime() : Infinity;
    const safeA = Number.isNaN(timeA) ? Infinity : timeA;
    const safeB = Number.isNaN(timeB) ? Infinity : timeB;
    return safeA - safeB;
  });
}

export function formatExpiry(expiresAt: string, now: Date = new Date()): string {
  if (!expiresAt) return "No expiry listed";
  const date = new Date(expiresAt);
  if (isNaN(date.getTime())) return "Unknown";
  const formatted = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (date.getTime() < now.getTime()) {
    return `Ended ${formatted}`;
  }
  return `Ends ${formatted}`;
}
