import type {
  Deal,
  OrderType,
  PriceProvenanceStatus,
  PriceRow,
  PriceType,
  PriceVerificationStatus,
} from "@/types";
import { dealSavings, isDealExpired } from "@/services/deals";

export const PRICE_FRESHNESS_MAX_DAYS = 90;

export interface PriceFreshnessInfo {
  isFresh: boolean;
  isStale: boolean;
  isExpired: boolean;
  isMissingTimestamp: boolean;
  ageDays: number | null;
  freshnessLabel: string;
}

export interface PriceProvenanceInfo {
  status: PriceProvenanceStatus;
  label: string;
  source: string;
  lastUpdatedAt?: string;
  verificationStatus: PriceVerificationStatus;
  priceType: PriceType;
  validUntil?: string;
  freshness: PriceFreshnessInfo;
}

export interface CostBreakdownInput {
  itemSubtotal: number | null | undefined;
  taxes?: number | null;
  packagingFee?: number | null;
  deliveryFee?: number | null;
  platformFee?: number | null;
  discount?: number | null;
  orderType?: OrderType;
  provenanceStatus?: PriceProvenanceStatus;
}

export interface ChargeLineItem {
  label: string;
  amount: number;
}

export interface CostBreakdownResult {
  isAvailable: boolean;
  isComplete: boolean;
  isEstimated: boolean;
  itemSubtotal: number | null;
  includedCharges: ChargeLineItem[];
  excludedCharges: string[];
  totalAdditionalFees: number;
  applicableDiscount: number;
  estimatedTotal: number | null;
  validationErrors: string[];
  provenance: PriceProvenanceStatus;
}

function isValidNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function evaluatePriceFreshness(
  row?: Pick<PriceRow, "lastUpdated" | "lastUpdatedAt" | "validUntil"> | null,
  now: Date = new Date()
): PriceFreshnessInfo {
  if (!row) {
    return {
      isFresh: false,
      isStale: false,
      isExpired: false,
      isMissingTimestamp: true,
      ageDays: null,
      freshnessLabel: "Unverified date",
    };
  }

  if (row.validUntil) {
    const validUntilMs = new Date(row.validUntil).getTime();
    if (!Number.isNaN(validUntilMs) && validUntilMs < now.getTime()) {
      return {
        isFresh: false,
        isStale: true,
        isExpired: true,
        isMissingTimestamp: false,
        ageDays: null,
        freshnessLabel: "Expired",
      };
    }
  }

  const rawTimestamp = row.lastUpdatedAt || row.lastUpdated;
  if (!rawTimestamp || !rawTimestamp.trim()) {
    return {
      isFresh: false,
      isStale: false,
      isExpired: false,
      isMissingTimestamp: true,
      ageDays: null,
      freshnessLabel: "Unverified date",
    };
  }

  const updatedMs = new Date(rawTimestamp).getTime();
  if (Number.isNaN(updatedMs)) {
    return {
      isFresh: false,
      isStale: false,
      isExpired: false,
      isMissingTimestamp: true,
      ageDays: null,
      freshnessLabel: "Unverified date",
    };
  }

  const ageDays = Math.max(0, Math.floor((now.getTime() - updatedMs) / (1000 * 60 * 60 * 24)));
  if (ageDays > PRICE_FRESHNESS_MAX_DAYS) {
    return {
      isFresh: false,
      isStale: true,
      isExpired: false,
      isMissingTimestamp: false,
      ageDays,
      freshnessLabel: `Outdated (${ageDays}d old)`,
    };
  }

  return {
    isFresh: true,
    isStale: false,
    isExpired: false,
    isMissingTimestamp: false,
    ageDays,
    freshnessLabel: "Current",
  };
}

export function resolvePriceProvenance(
  row?: PriceRow | null,
  now: Date = new Date()
): PriceProvenanceInfo {
  const freshness = evaluatePriceFreshness(row, now);

  if (!row || !row.isAvailable || row.itemPrice === null || !Number.isFinite(row.itemPrice)) {
    return {
      status: "unavailable",
      label: "Unavailable",
      source: row?.source || row?.platform || "Not reported",
      lastUpdatedAt: row?.lastUpdatedAt || row?.lastUpdated,
      verificationStatus: "unavailable",
      priceType: row?.priceType || "fixed",
      validUntil: row?.validUntil,
      freshness,
    };
  }

  const explicitSource = (row.source || row.sourceNote || "").trim();

  switch (row.verificationStatus) {
    case "verified_menu":
    case "verified_manual": {
      // Never label a price "Verified" if expired, stale (>90d), missing timestamp, or missing source
      if (freshness.isExpired) {
        return {
          status: "indicative",
          label: "Expired",
          source: explicitSource || row.platform,
          lastUpdatedAt: row.lastUpdatedAt || row.lastUpdated,
          verificationStatus: row.verificationStatus,
          priceType: row.priceType || "menu_card",
          validUntil: row.validUntil,
          freshness,
        };
      }
      if (freshness.isStale) {
        return {
          status: "indicative",
          label: "Outdated",
          source: explicitSource || row.platform,
          lastUpdatedAt: row.lastUpdatedAt || row.lastUpdated,
          verificationStatus: row.verificationStatus,
          priceType: row.priceType || "menu_card",
          validUntil: row.validUntil,
          freshness,
        };
      }
      if (freshness.isMissingTimestamp || !explicitSource) {
        return {
          status: "estimated",
          label: "Estimated",
          source: explicitSource || `${row.platform} (Unverified source/date)`,
          lastUpdatedAt: row.lastUpdatedAt || row.lastUpdated,
          verificationStatus: row.verificationStatus,
          priceType: row.priceType || "fixed",
          validUntil: row.validUntil,
          freshness,
        };
      }

      return {
        status: "verified",
        label: "Verified",
        source: explicitSource,
        lastUpdatedAt: row.lastUpdatedAt || row.lastUpdated,
        verificationStatus: row.verificationStatus,
        priceType: row.priceType || (row.verificationStatus === "verified_menu" ? "menu_card" : "fixed"),
        validUntil: row.validUntil,
        freshness,
      };
    }
    case "estimated":
      return {
        status: "estimated",
        label: "Estimated",
        source: explicitSource || `${row.platform} Estimate`,
        lastUpdatedAt: row.lastUpdatedAt || row.lastUpdated,
        verificationStatus: row.verificationStatus,
        priceType: row.priceType || "range",
        validUntil: row.validUntil,
        freshness,
      };
    case "demo_simulated":
    case "indicative":
    default:
      return {
        status: "indicative",
        label: "Indicative",
        source: explicitSource || `${row.platform} Simulated Model`,
        lastUpdatedAt: row.lastUpdatedAt || row.lastUpdated,
        verificationStatus: row.verificationStatus,
        priceType: row.priceType || "simulated",
        validUntil: row.validUntil,
        freshness,
      };
  }
}

/**
 * Transparent Cost Calculator:
 *   Estimated Total = Item Subtotal + Taxes + Packaging + Delivery + Platform Fee - Discounts
 *
 * Rules:
 * - Never counts unavailable (null/undefined) fees as 0 in includedCharges.
 * - Lists every missing fee under excludedCharges.
 * - Rejects negative numbers via validationErrors.
 */
export function calculateCostBreakdown(input: CostBreakdownInput): CostBreakdownResult {
  const validationErrors: string[] = [];

  if (input.itemSubtotal === null || input.itemSubtotal === undefined || !Number.isFinite(input.itemSubtotal)) {
    return {
      isAvailable: false,
      isComplete: false,
      isEstimated: true,
      itemSubtotal: null,
      includedCharges: [],
      excludedCharges: ["Item subtotal (Unavailable)"],
      totalAdditionalFees: 0,
      applicableDiscount: 0,
      estimatedTotal: null,
      validationErrors: ["Item subtotal is unavailable."],
      provenance: "unavailable",
    };
  }

  if (input.itemSubtotal < 0) {
    validationErrors.push("Item subtotal cannot be negative.");
  }

  const optionalInputs: { key: keyof CostBreakdownInput; label: string; requiredForDelivery?: boolean }[] = [
    { key: "taxes", label: "Taxes" },
    { key: "packagingFee", label: "Packaging charge" },
    { key: "deliveryFee", label: "Delivery charge", requiredForDelivery: true },
    { key: "platformFee", label: "Platform fee" },
  ];

  const includedCharges: ChargeLineItem[] = [];
  const excludedCharges: string[] = [];
  let totalAdditionalFees = 0;
  let missingRequiredForChannel = false;

  for (const field of optionalInputs) {
    const val = input[field.key];
    // For dine-in, delivery & packaging charges are not applicable rather than missing
    if (input.orderType === "dine-in" && (field.key === "deliveryFee" || field.key === "packagingFee" || field.key === "platformFee")) {
      continue;
    }
    if (input.orderType === "takeaway" && (field.key === "deliveryFee" || field.key === "platformFee")) {
      continue;
    }

    if (typeof val === "number") {
      if (!Number.isFinite(val) || val < 0) {
        validationErrors.push(`${field.label} cannot be negative.`);
        excludedCharges.push(`${field.label} (Invalid)`);
        if (field.requiredForDelivery && input.orderType === "delivery") {
          missingRequiredForChannel = true;
        }
      } else {
        includedCharges.push({ label: field.label, amount: val });
        totalAdditionalFees += val;
      }
    } else {
      excludedCharges.push(`${field.label} (Unavailable)`);
      if (field.requiredForDelivery && input.orderType === "delivery") {
        missingRequiredForChannel = true;
      }
    }
  }

  let applicableDiscount = 0;
  if (typeof input.discount === "number") {
    if (!Number.isFinite(input.discount) || input.discount < 0) {
      validationErrors.push("Discount cannot be negative.");
    } else {
      applicableDiscount = input.discount;
    }
  }

  if (validationErrors.length > 0) {
    return {
      isAvailable: false,
      isComplete: false,
      isEstimated: true,
      itemSubtotal: input.itemSubtotal,
      includedCharges,
      excludedCharges,
      totalAdditionalFees,
      applicableDiscount,
      estimatedTotal: null,
      validationErrors,
      provenance: input.provenanceStatus || "unavailable",
    };
  }

  const safeSubtotal = isValidNonNegative(input.itemSubtotal) ? input.itemSubtotal : 0;
  const rawTotal = safeSubtotal + totalAdditionalFees - applicableDiscount;
  const estimatedTotal = Math.max(0, Math.round(rawTotal * 100) / 100);

  const provenance = input.provenanceStatus || "estimated";
  const isComplete = !missingRequiredForChannel && excludedCharges.length === 0;
  const isEstimated = !isComplete || provenance !== "verified";

  return {
    isAvailable: true,
    isComplete,
    isEstimated,
    itemSubtotal: safeSubtotal,
    includedCharges,
    excludedCharges,
    totalAdditionalFees,
    applicableDiscount,
    estimatedTotal,
    validationErrors: [],
    provenance,
  };
}

export function getBestApplicableDeal(deals: Deal[], itemSubtotal: number | null): { deal: Deal | null; discountAmount: number } {
  if (!Array.isArray(deals) || deals.length === 0 || itemSubtotal === null || itemSubtotal <= 0) {
    return { deal: null, discountAmount: 0 };
  }

  const activeDeals = deals.filter(
    (d) => d.published !== false && d.active !== false && !d.archived && !isDealExpired(d)
  );
  if (activeDeals.length === 0) return { deal: null, discountAmount: 0 };

  const sorted = [...activeDeals].sort((a, b) => dealSavings(b) - dealSavings(a));
  const best = sorted[0];
  const discountAmount = Math.min(itemSubtotal, dealSavings(best));
  return { deal: best, discountAmount };
}

export function calculateCostFromPriceRow(
  row: PriceRow | undefined | null,
  applicableDeal?: Deal | null
): CostBreakdownResult {
  const provenance = resolvePriceProvenance(row);
  if (!row || !row.isAvailable || row.itemPrice === null) {
    return calculateCostBreakdown({ itemSubtotal: null, provenanceStatus: "unavailable" });
  }

  const rowDiscount = typeof row.discount === "number" && row.discount > 0 ? row.discount : 0;
  const dealDiscount =
    applicableDeal && !isDealExpired(applicableDeal) && applicableDeal.published !== false && applicableDeal.active !== false
      ? Math.min(row.itemPrice, dealSavings(applicableDeal))
      : 0;

  return calculateCostBreakdown({
    itemSubtotal: row.itemPrice,
    taxes: row.taxes,
    packagingFee: row.packagingFee,
    deliveryFee: row.deliveryFee,
    platformFee: row.platformFee,
    discount: Math.max(rowDiscount, dealDiscount),
    orderType: row.orderType,
    provenanceStatus: provenance.status,
  });
}
