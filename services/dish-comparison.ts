import type {
  DishPriceComparison,
  MenuItem,
  PriceProvenanceStatus,
  PriceRow,
  Restaurant,
} from "@/types";
import { resolvePriceProvenance } from "@/services/cost-calculator";

export interface ParsedServing {
  raw: string;
  quantity: number | null;
  unit: "g" | "ml" | "pcs" | "slices" | "inch" | null;
  normalizedLabel: string;
  isWeightOrVolume: boolean;
}

export interface SelectableDishOption {
  key: string;
  name: string;
  category?: string;
  description?: string;
  price: number | null;
  servingSize?: string;
  isAvailable: boolean;
  provenance: PriceProvenanceStatus;
  provenanceLabel?: string;
  lastUpdated?: string;
  menuItem?: MenuItem;
  priceComparison?: DishPriceComparison;
}

export interface SelectedRestaurantDish {
  restaurant: Restaurant;
  dish: SelectableDishOption | null;
}

export interface DishComparisonEntry {
  restaurant: Restaurant;
  dish: SelectableDishOption | null;
  parsedServing: ParsedServing | null;
  pricePer100Unit: number | null;
  unitLabel: "100g" | "100ml" | null;
}

export interface DishComparisonAnalysis {
  entries: DishComparisonEntry[];
  dishNamesMatch: boolean;
  portionsMatch: boolean;
  portionMismatchWarning: string | null;
  unitComparable: boolean;
  canDeclareWinner: boolean;
  insufficientDataReason: string | null;
  winnerRestaurantId: string | null;
  cheapestPrice: number | null;
  priceDifference: number | null;
  percentageDifference: number | null;
  comparisonBasis: "identical_portion" | "per_100_unit" | null;
}

/**
 * Parses a serving size string like "Regular (250 ml)", "Meal Bowl (350 g)", or "10-inch (6 Slices)".
 * Returns null quantity/unit when no explicit measurement is present.
 */
export function parseServingMeasurement(servingSize?: string | null): ParsedServing | null {
  if (!servingSize || !servingSize.trim()) return null;
  const raw = servingSize.trim();

  // Match weight/volume first (e.g., 250 ml, 350g, 1.5 l, 0.5 kg)
  const wvMatch = raw.match(/(\d+(?:\.\d+)?)\s*(ml|l|g|gm|gms|kg)\b/i);
  if (wvMatch) {
    let quantity = parseFloat(wvMatch[1]);
    let unitRaw = wvMatch[2].toLowerCase();
    if (unitRaw === "kg") {
      quantity *= 1000;
      unitRaw = "g";
    } else if (unitRaw === "l") {
      quantity *= 1000;
      unitRaw = "ml";
    } else if (unitRaw === "gm" || unitRaw === "gms") {
      unitRaw = "g";
    }
    const unit = unitRaw as "g" | "ml";
    return {
      raw,
      quantity,
      unit,
      normalizedLabel: `${quantity} ${unit}`,
      isWeightOrVolume: true,
    };
  }

  // Match pieces / slices / inch
  const countMatch = raw.match(/(\d+(?:\.\d+)?)\s*(slices?|pcs|pieces?)\b/i);
  if (countMatch) {
    const quantity = parseFloat(countMatch[1]);
    const unit = countMatch[2].toLowerCase().startsWith("slice") ? "slices" : "pcs";
    return {
      raw,
      quantity,
      unit,
      normalizedLabel: `${quantity} ${unit}`,
      isWeightOrVolume: false,
    };
  }

  const inchMatch = raw.match(/(\d+(?:\.\d+)?)\s*-?\s*inch\b/i);
  if (inchMatch) {
    const quantity = parseFloat(inchMatch[1]);
    return {
      raw,
      quantity,
      unit: "inch",
      normalizedLabel: `${quantity} inch`,
      isWeightOrVolume: false,
    };
  }

  return {
    raw,
    quantity: null,
    unit: null,
    normalizedLabel: raw.toLowerCase(),
    isWeightOrVolume: false,
  };
}

export function calculatePricePer100Unit(
  price: number | null,
  parsed: ParsedServing | null
): { pricePer100: number | null; unitLabel: "100g" | "100ml" | null } {
  if (
    price === null ||
    !Number.isFinite(price) ||
    price < 0 ||
    !parsed ||
    !parsed.isWeightOrVolume ||
    !parsed.quantity ||
    parsed.quantity <= 0
  ) {
    return { pricePer100: null, unitLabel: null };
  }
  const per100 = Math.round(((price / parsed.quantity) * 100) * 100) / 100;
  return {
    pricePer100: per100,
    unitLabel: parsed.unit === "ml" ? "100ml" : "100g",
  };
}

/**
 * Builds unified selectable dish options for a restaurant from its MongoDB
 * `menu_items` and `price_comparisons` without duplicating records.
 */
export function buildSelectableDishes(
  menu: MenuItem[],
  priceComparisons: DishPriceComparison[]
): SelectableDishOption[] {
  const byNormalizedName = new Map<string, SelectableDishOption>();

  // Index price comparisons first (richest portion & provenance data)
  for (const pc of priceComparisons) {
    const key = pc.itemName.trim().toLowerCase();
    const availableRows = pc.rows.filter((r) => r.isAvailable && r.itemPrice !== null);
    const bestRow: PriceRow | undefined =
      availableRows.find((r) => r.orderType === "dine-in") ??
      [...availableRows].sort((a, b) => (a.itemPrice ?? Infinity) - (b.itemPrice ?? Infinity))[0] ??
      pc.rows[0];

    const provenance = resolvePriceProvenance(bestRow);
    byNormalizedName.set(key, {
      key: `pc:${key}`,
      name: pc.itemName,
      description: pc.description,
      price: bestRow?.isAvailable ? bestRow.itemPrice : null,
      servingSize: pc.servingSize || bestRow?.servingSize,
      isAvailable: Boolean(bestRow?.isAvailable && bestRow?.itemPrice !== null),
      provenance: provenance.status,
      provenanceLabel: provenance.label,
      lastUpdated: bestRow?.lastUpdatedAt || bestRow?.lastUpdated,
      priceComparison: pc,
    });
  }

  // Merge menu items (attaching matching MenuItem metadata or adding menu-only dishes)
  for (const item of menu) {
    const key = item.name.trim().toLowerCase();
    const existing = byNormalizedName.get(key);
    const available = item.isAvailable !== false && Number.isFinite(item.price) && item.price >= 0;

    if (existing) {
      existing.category = item.category;
      existing.description = existing.description || item.description;
      existing.menuItem = item;
      if (!existing.servingSize && item.servingSize) {
        existing.servingSize = item.servingSize;
      }
      if (existing.price === null && available) {
        existing.price = item.price;
        existing.isAvailable = true;
        existing.provenance = "estimated";
      }
      if (item.isAvailable === false) {
        existing.isAvailable = false;
      }
    } else {
      byNormalizedName.set(key, {
        key: `menu:${item.id}`,
        name: item.name,
        category: item.category,
        description: item.description,
        price: available ? item.price : null,
        servingSize: item.servingSize,
        isAvailable: available,
        provenance: available ? "estimated" : "unavailable",
        lastUpdated: item.lastUpdated,
        menuItem: item,
      });
    }
  }

  return Array.from(byNormalizedName.values());
}

function normalizeTokens(text?: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

/**
 * Scores how well a candidate dish matches a reference dish by name, category,
 * ingredients/description, and portion size.
 */
export function scoreDishMatch(reference: SelectableDishOption, candidate: SelectableDishOption): number {
  const refName = reference.name.trim().toLowerCase();
  const candName = candidate.name.trim().toLowerCase();
  if (refName === candName) return 100;

  let score = 0;
  const refTokens = new Set(normalizeTokens(reference.name));
  const candTokens = normalizeTokens(candidate.name);
  const overlap = candTokens.filter((t) => refTokens.has(t)).length;
  if (overlap > 0) {
    score += overlap * 25;
  }

  if (reference.category && candidate.category && reference.category === candidate.category) {
    score += 15;
  }

  const refDesc = new Set(normalizeTokens(reference.description));
  const candDesc = normalizeTokens(candidate.description);
  const descOverlap = candDesc.filter((t) => refDesc.has(t)).length;
  if (descOverlap > 0) {
    score += Math.min(20, descOverlap * 5);
  }

  const refPortion = parseServingMeasurement(reference.servingSize);
  const candPortion = parseServingMeasurement(candidate.servingSize);
  if (refPortion && candPortion && refPortion.normalizedLabel === candPortion.normalizedLabel) {
    score += 10;
  }

  return score;
}

/**
 * Analyzes selected dishes across 1-3 restaurants with strict fairness guards:
 * - Never declares a winner if fewer than 2 available dishes have valid prices.
 * - Never treats different portion sizes as equivalent unless standardized per-100g/ml unit prices match.
 */
export function analyzeDishComparison(selections: SelectedRestaurantDish[]): DishComparisonAnalysis {
  const entries: DishComparisonEntry[] = selections.map(({ restaurant, dish }) => {
    const parsedServing = parseServingMeasurement(dish?.servingSize);
    const { pricePer100, unitLabel } = calculatePricePer100Unit(dish?.price ?? null, parsedServing);
    return {
      restaurant,
      dish,
      parsedServing,
      pricePer100Unit: pricePer100,
      unitLabel,
    };
  });

  const selectedEntries = entries.filter((e) => e.dish !== null);
  if (selectedEntries.length < 2) {
    return {
      entries,
      dishNamesMatch: false,
      portionsMatch: false,
      portionMismatchWarning: null,
      unitComparable: false,
      canDeclareWinner: false,
      insufficientDataReason: "Select a dish from at least two restaurants to compare.",
      winnerRestaurantId: null,
      cheapestPrice: null,
      priceDifference: null,
      percentageDifference: null,
      comparisonBasis: null,
    };
  }

  const availableEntries = selectedEntries.filter(
    (e) => e.dish && e.dish.isAvailable && e.dish.price !== null && Number.isFinite(e.dish.price)
  );
  if (availableEntries.length < 2) {
    return {
      entries,
      dishNamesMatch: false,
      portionsMatch: false,
      portionMismatchWarning: null,
      unitComparable: false,
      canDeclareWinner: false,
      insufficientDataReason: "At least two selected dishes must be available with valid prices.",
      winnerRestaurantId: null,
      cheapestPrice: null,
      priceDifference: null,
      percentageDifference: null,
      comparisonBasis: null,
    };
  }

  const normalizedNames = availableEntries.map((e) => e.dish!.name.trim().toLowerCase());
  const dishNamesMatch = normalizedNames.every((n) => n === normalizedNames[0]);

  const portionLabels = availableEntries.map((e) => e.parsedServing?.normalizedLabel || null);
  const allHavePortions = portionLabels.every((p) => p !== null);
  const portionsMatch = allHavePortions && portionLabels.every((p) => p === portionLabels[0]);

  // Check if all have the same standardized weight/volume unit (all g or all ml)
  const unitLabels = availableEntries.map((e) => e.unitLabel);
  const unitComparable =
    unitLabels.every((u) => u !== null) && unitLabels.every((u) => u === unitLabels[0]);

  let portionMismatchWarning: string | null = null;
  if (dishNamesMatch && !portionsMatch) {
    if (!allHavePortions) {
      portionMismatchWarning =
        "Portion size is missing for one or more dishes. Direct price comparison cannot assume identical serving sizes.";
    } else {
      const detail = availableEntries
        .map((e) => `${e.restaurant.name}: ${e.dish?.servingSize || "Unspecified"}`)
        .join(" vs. ");
      portionMismatchWarning = `Portion sizes differ (${detail}). Raw dish prices are not directly equivalent${
        unitComparable ? "; comparing standardized price per " + unitLabels[0] + " instead." : "."
      }`;
    }
  }

  if (!dishNamesMatch) {
    return {
      entries,
      dishNamesMatch: false,
      portionsMatch,
      portionMismatchWarning,
      unitComparable,
      canDeclareWinner: false,
      insufficientDataReason:
        "Selected dishes have different names. Fair price winner is withheld when dishes are not equivalent.",
      winnerRestaurantId: null,
      cheapestPrice: null,
      priceDifference: null,
      percentageDifference: null,
      comparisonBasis: null,
    };
  }

  // Same dish name + identical portions -> compare raw price
  if (portionsMatch) {
    const sorted = [...availableEntries].sort((a, b) => a.dish!.price! - b.dish!.price!);
    const cheapest = sorted[0].dish!.price!;
    const priciest = sorted[sorted.length - 1].dish!.price!;
    const diff = Math.round((priciest - cheapest) * 100) / 100;
    const pct = priciest > 0 ? Math.round((diff / priciest) * 100) : 0;

    return {
      entries,
      dishNamesMatch: true,
      portionsMatch: true,
      portionMismatchWarning: null,
      unitComparable,
      canDeclareWinner: true,
      insufficientDataReason: null,
      winnerRestaurantId: diff > 0 ? sorted[0].restaurant.id : null,
      cheapestPrice: cheapest,
      priceDifference: diff,
      percentageDifference: pct,
      comparisonBasis: "identical_portion",
    };
  }

  // Same dish name + different portions, but both have standardized g or ml -> compare per 100g/100ml
  if (unitComparable) {
    const sorted = [...availableEntries].sort((a, b) => a.pricePer100Unit! - b.pricePer100Unit!);
    const cheapestUnit = sorted[0].pricePer100Unit!;
    const priciestUnit = sorted[sorted.length - 1].pricePer100Unit!;
    const diff = Math.round((priciestUnit - cheapestUnit) * 100) / 100;
    const pct = priciestUnit > 0 ? Math.round((diff / priciestUnit) * 100) : 0;

    return {
      entries,
      dishNamesMatch: true,
      portionsMatch: false,
      portionMismatchWarning,
      unitComparable: true,
      canDeclareWinner: true,
      insufficientDataReason: null,
      winnerRestaurantId: diff > 0 ? sorted[0].restaurant.id : null,
      cheapestPrice: cheapestUnit,
      priceDifference: diff,
      percentageDifference: pct,
      comparisonBasis: "per_100_unit",
    };
  }

  // Same dish name, missing or incompatible portions -> do NOT declare a winner
  return {
    entries,
    dishNamesMatch: true,
    portionsMatch: false,
    portionMismatchWarning,
    unitComparable: false,
    canDeclareWinner: false,
    insufficientDataReason:
      portionMismatchWarning || "Insufficient portion-size data to declare a fair winner.",
    winnerRestaurantId: null,
    cheapestPrice: null,
    priceDifference: null,
    percentageDifference: null,
    comparisonBasis: null,
  };
}
