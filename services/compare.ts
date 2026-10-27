import type { Restaurant } from "@/types";

/** Normalizes a value into 0–1 given the min/max across the compared set. Higher input = higher output. */
function normalizeHigherIsBetter(value: number, min: number, max: number): number {
  if (max === min) return 1;
  return (value - min) / (max - min);
}

/** Same as above but for values where lower is better (price, distance). */
function normalizeLowerIsBetter(value: number, min: number, max: number): number {
  if (max === min) return 1;
  return 1 - (value - min) / (max - min);
}

export interface BestMatchResult {
  restaurant: Restaurant;
  reason: string;
}

/**
 * Picks the "Khao Hatke Pick" among the restaurants currently being
 * compared. This is a simple, transparent weighted score — not AI — so the
 * reasoning stays auditable:
 *
 *   score = normalizedRating   * 0.40
 *         + normalizedPrice    * 0.30   (cheaper priceForTwo scores higher)
 *         + normalizedDistance * 0.15   (closer scores higher)
 *         + normalizedSavings  * 0.15   (bigger listedPrice − bestPrice gap scores higher)
 *
 * All four inputs are normalized against the min/max of the restaurants
 * actually being compared, so the score is relative to this specific
 * comparison, not some global scale.
 */
export function getBestMatch(restaurants: Restaurant[]): BestMatchResult | null {
  if (restaurants.length === 0) return null;
  if (restaurants.length === 1) {
    return { restaurant: restaurants[0], reason: "The only place in this comparison." };
  }

  const ratings = restaurants.map((r) => r.rating);
  const validPrices = restaurants
    .map((r) => r.priceForTwo)
    .filter((p): p is number => p !== null && Number.isFinite(p) && p > 0);
  const validDistances = restaurants
    .map((r) => r.distanceKm)
    .filter((d): d is number => d !== null && d !== undefined && Number.isFinite(d));
  const savingsValues = restaurants.map((r) =>
    r.listedPrice !== null && r.bestPrice !== null && r.listedPrice > r.bestPrice
      ? r.listedPrice - r.bestPrice
      : 0
  );

  const ratingRange = [Math.min(...ratings), Math.max(...ratings)] as const;
  const priceRange =
    validPrices.length > 0 ? ([Math.min(...validPrices), Math.max(...validPrices)] as const) : ([500, 500] as const);
  const distanceRange =
    validDistances.length > 0 ? ([Math.min(...validDistances), Math.max(...validDistances)] as const) : ([2, 2] as const);
  const savingsRange = [Math.min(...savingsValues), Math.max(...savingsValues)] as const;

  const scored = restaurants.map((r) => {
    const normalizedRating = normalizeHigherIsBetter(r.rating, ...ratingRange);
    const normalizedPrice =
      r.priceForTwo !== null && Number.isFinite(r.priceForTwo)
        ? normalizeLowerIsBetter(r.priceForTwo, ...priceRange)
        : 0.5; // Neutral score when price is unlisted
    const normalizedDistance =
      r.distanceKm !== null && r.distanceKm !== undefined && Number.isFinite(r.distanceKm)
        ? normalizeLowerIsBetter(r.distanceKm, ...distanceRange)
        : 0.5; // Neutral score when distance is unlisted
    const savings =
      r.listedPrice !== null && r.bestPrice !== null && r.listedPrice > r.bestPrice
        ? r.listedPrice - r.bestPrice
        : 0;
    const normalizedSavings = normalizeHigherIsBetter(savings, ...savingsRange);

    const score =
      normalizedRating * 0.4 + normalizedPrice * 0.3 + normalizedDistance * 0.15 + normalizedSavings * 0.15;

    return { restaurant: r, score, normalizedRating, normalizedPrice, normalizedDistance, normalizedSavings };
  });

  scored.sort((a, b) => b.score - a.score);
  const winner = scored[0];

  const reasons: string[] = [];
  if (winner.normalizedRating >= 0.66) reasons.push("strong rating");
  if (winner.normalizedPrice >= 0.66) reasons.push("better price");
  if (winner.normalizedDistance >= 0.66) reasons.push("closer distance");
  if (winner.normalizedSavings >= 0.66) reasons.push("bigger savings");

  const reason =
    reasons.length > 0
      ? `Best combination of ${reasons.join(", ")}.`
      : "Best overall balance of price, rating and distance.";

  return { restaurant: winner.restaurant, reason };
}
