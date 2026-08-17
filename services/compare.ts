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
  const prices = restaurants.map((r) => r.priceForTwo);
  const distances = restaurants.map((r) => r.distanceKm);
  const savingsValues = restaurants.map((r) => r.listedPrice - r.bestPrice);

  const ratingRange = [Math.min(...ratings), Math.max(...ratings)] as const;
  const priceRange = [Math.min(...prices), Math.max(...prices)] as const;
  const distanceRange = [Math.min(...distances), Math.max(...distances)] as const;
  const savingsRange = [Math.min(...savingsValues), Math.max(...savingsValues)] as const;

  const scored = restaurants.map((r) => {
    const normalizedRating = normalizeHigherIsBetter(r.rating, ...ratingRange);
    const normalizedPrice = normalizeLowerIsBetter(r.priceForTwo, ...priceRange);
    const normalizedDistance = normalizeLowerIsBetter(r.distanceKm, ...distanceRange);
    const normalizedSavings = normalizeHigherIsBetter(r.listedPrice - r.bestPrice, ...savingsRange);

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
