import type { CompareBundleItem, Restaurant } from "@/types";
import { calculateCostFromPriceRow, getBestApplicableDeal, resolvePriceProvenance } from "@/services/cost-calculator";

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

export interface RestaurantValueMetrics {
  restaurantId: string;
  estimatedTotal: number | null;
  additionalCharges: number;
  discountApplied: number;
  dataCompleteness: number; // 0..1
  hasVerifiedPricing: boolean;
  score: number;
}

export interface BestValueAnalysisResult {
  restaurant: Restaurant;
  reason: string;
  metricsById: Record<string, RestaurantValueMetrics>;
}

/**
 * Picks the "Khao Hatke Pick" among the restaurants currently being compared.
 * Simple, transparent weighted score — not AI.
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
        : 0.25; // Penalize unlisted price instead of giving neutral 0.5
    const normalizedDistance =
      r.distanceKm !== null && r.distanceKm !== undefined && Number.isFinite(r.distanceKm)
        ? normalizeLowerIsBetter(r.distanceKm, ...distanceRange)
        : 0.35;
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

/**
 * Transparent Best Value Analysis across full CompareBundleItem records.
 * Evaluates:
 *   - Total estimated expenditure (35%)
 *   - Data completeness & verified provenance (25%)
 *   - Applicable deal discounts (15%)
 *   - Lower additional charges (10%)
 *   - Customer rating (15%)
 */
export function getBestValueAnalysis(bundles: CompareBundleItem[]): BestValueAnalysisResult | null {
  if (bundles.length === 0) return null;
  if (bundles.length === 1) {
    const r = bundles[0].restaurant;
    return {
      restaurant: r,
      reason: "Add at least one more restaurant to compare total value side-by-side.",
      metricsById: {
        [r.id]: {
          restaurantId: r.id,
          estimatedTotal: r.bestPrice ?? r.priceForTwo,
          additionalCharges: 0,
          discountApplied: 0,
          dataCompleteness: r.priceForTwo ? 0.5 : 0.25,
          hasVerifiedPricing: false,
          score: 1,
        },
      },
    };
  }

  const rawEntries = bundles.map((bundle) => {
    const allRows = bundle.priceComparisons.flatMap((pc) => pc.rows).filter((r) => r.isAvailable && r.itemPrice !== null);
    const cheapestRow = [...allRows].sort((a, b) => (a.finalPrice ?? Infinity) - (b.finalPrice ?? Infinity))[0];
    const { deal } = getBestApplicableDeal(bundle.deals, cheapestRow?.itemPrice ?? null);
    const breakdown = calculateCostFromPriceRow(cheapestRow, deal);
    const provenance = resolvePriceProvenance(cheapestRow);

    const estimatedTotal = breakdown.estimatedTotal ?? bundle.restaurant.bestPrice ?? bundle.restaurant.priceForTwo ?? null;

    // Measure data completeness (priceForTwo, dish rows, known charges, verified provenance)
    let knownSignals = 0;
    const totalSignals = 4;
    if (bundle.restaurant.priceForTwo !== null && bundle.restaurant.priceForTwo > 0) knownSignals += 1;
    if (cheapestRow && cheapestRow.itemPrice !== null) knownSignals += 1;
    if (breakdown.isComplete) knownSignals += 1;
    if (provenance.status === "verified") knownSignals += 1;

    return {
      restaurant: bundle.restaurant,
      estimatedTotal,
      additionalCharges: breakdown.totalAdditionalFees,
      discountApplied: breakdown.applicableDiscount,
      dataCompleteness: knownSignals / totalSignals,
      hasVerifiedPricing: provenance.status === "verified",
    };
  });

  const validTotals = rawEntries.map((e) => e.estimatedTotal).filter((v): v is number => v !== null && v > 0);
  const totalRange = validTotals.length > 0 ? ([Math.min(...validTotals), Math.max(...validTotals)] as const) : ([500, 500] as const);
  const feeValues = rawEntries.map((e) => e.additionalCharges);
  const feeRange = [Math.min(...feeValues), Math.max(...feeValues)] as const;
  const discountValues = rawEntries.map((e) => e.discountApplied);
  const discountRange = [Math.min(...discountValues), Math.max(...discountValues)] as const;
  const ratingValues = rawEntries.map((e) => e.restaurant.rating);
  const ratingRange = [Math.min(...ratingValues), Math.max(...ratingValues)] as const;

  const metricsById: Record<string, RestaurantValueMetrics> = {};
  const scored = rawEntries.map((entry) => {
    const normTotal =
      entry.estimatedTotal !== null ? normalizeLowerIsBetter(entry.estimatedTotal, ...totalRange) : 0.15;
    const normFees = normalizeLowerIsBetter(entry.additionalCharges, ...feeRange);
    const normDiscount = normalizeHigherIsBetter(entry.discountApplied, ...discountRange);
    const normRating = normalizeHigherIsBetter(entry.restaurant.rating, ...ratingRange);

    const score =
      normTotal * 0.35 +
      entry.dataCompleteness * 0.25 +
      normDiscount * 0.15 +
      normFees * 0.1 +
      normRating * 0.15;

    metricsById[entry.restaurant.id] = {
      restaurantId: entry.restaurant.id,
      estimatedTotal: entry.estimatedTotal,
      additionalCharges: entry.additionalCharges,
      discountApplied: entry.discountApplied,
      dataCompleteness: entry.dataCompleteness,
      hasVerifiedPricing: entry.hasVerifiedPricing,
      score,
    };

    return { entry, score, normTotal, normDiscount };
  });

  scored.sort((a, b) => b.score - a.score);
  const winner = scored[0];

  const reasons: string[] = [];
  if (winner.normTotal >= 0.66 && winner.entry.estimatedTotal !== null) {
    reasons.push(`lowest estimated total (₹${Math.round(winner.entry.estimatedTotal)})`);
  }
  if (winner.entry.hasVerifiedPricing) {
    reasons.push("verified menu pricing");
  }
  if (winner.entry.dataCompleteness >= 0.75) {
    reasons.push("complete fee breakdown");
  }
  if (winner.entry.discountApplied > 0) {
    reasons.push(`₹${Math.round(winner.entry.discountApplied)} active deal discount`);
  }
  if (winner.entry.restaurant.rating >= 4.3) {
    reasons.push(`${winner.entry.restaurant.rating.toFixed(1)}★ rating`);
  }

  const reason =
    reasons.length > 0
      ? `Selected for ${reasons.join(", ")}.`
      : "Best transparent balance of estimated cost, data completeness, fees, and rating.";

  return {
    restaurant: winner.entry.restaurant,
    reason,
    metricsById,
  };
}
