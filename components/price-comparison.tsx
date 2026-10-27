"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";
import type { DishPriceComparison, OrderType, PriceRow, PriceVerificationStatus } from "@/types";
import { Utensils, Bike, ShoppingBag, Info, CheckCircle2, Clock, Scale } from "lucide-react";

interface PriceComparisonProps {
  itemName?: string;
  rows?: PriceRow[];
  dishes?: DishPriceComparison[];
  restaurantName?: string;
  restaurantId?: string;
}

function OrderTypeIcon({ type }: { type: OrderType }) {
  switch (type) {
    case "dine-in":
      return <Utensils className="h-3.5 w-3.5 text-curry-600 shrink-0" />;
    case "delivery":
      return <Bike className="h-3.5 w-3.5 text-chili shrink-0" />;
    case "takeaway":
      return <ShoppingBag className="h-3.5 w-3.5 text-amber-700 shrink-0" />;
    default:
      return null;
  }
}

function VerificationBadge({ status }: { status: PriceVerificationStatus }) {
  switch (status) {
    case "verified_menu":
      return (
        <span
          title="Directly verified from restaurant's physical menu card"
          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400"
        >
          <CheckCircle2 className="h-3 w-3 text-emerald-400" /> In-Store Menu
        </span>
      );
    case "verified_manual":
      return (
        <span
          title="Manually confirmed by Khao Hatke team"
          className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300"
        >
          <CheckCircle2 className="h-3 w-3 text-sky-400" /> Verified Entry
        </span>
      );
    case "estimated":
      return (
        <span
          title="Estimated based on regional dish averages"
          className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300"
        >
          Estimated Average
        </span>
      );
    case "demo_simulated":
    default:
      return (
        <span
          title="Simulated aggregator delivery model for demonstration. Not a live quote."
          className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-stone-400"
        >
          Simulated (Demo)
        </span>
      );
  }
}

function isRowCompleteAndAvailable(row: PriceRow): boolean {
  if (!row.isAvailable || row.finalPrice === null || !Number.isFinite(row.finalPrice)) {
    return false;
  }
  if (row.itemPrice === null || !Number.isFinite(row.itemPrice)) {
    return false;
  }
  if (row.orderType === "delivery" && (row.deliveryFee === null || !Number.isFinite(row.deliveryFee))) {
    return false;
  }
  return true;
}

export interface FeeBreakdown {
  total: number;
  knownCount: number;
  totalComponents: number;
}

/**
 * Aggregates secondary price components (platform and packaging fees) using Array.prototype.reduce().
 * Accurately tracks known vs. missing components to distinguish complete totals from partial or unavailable fees.
 */
export function aggregateOtherFees(row: PriceRow): FeeBreakdown {
  const feeComponents: (number | null | undefined)[] = [row.platformFee, row.packagingFee];

  return feeComponents.reduce<FeeBreakdown>(
    (acc, fee) => {
      acc.totalComponents += 1;
      if (typeof fee === "number" && Number.isFinite(fee) && fee >= 0) {
        acc.total += fee;
        acc.knownCount += 1;
      }
      return acc;
    },
    { total: 0, knownCount: 0, totalComponents: 0 }
  );
}

function formatOtherFees(row: PriceRow): string {
  if (row.orderType === "dine-in") return "N/A";
  const { total, knownCount, totalComponents } = aggregateOtherFees(row);

  if (knownCount === 0) {
    return "Unavailable";
  }
  if (knownCount === totalComponents) {
    return total > 0 ? formatINR(total) : "₹0";
  }
  return `${formatINR(total)} (incomplete)`;
}

export function PriceComparison({
  itemName = "Popular dish",
  rows = [],
  dishes = [],
  restaurantName,
  restaurantId,
}: PriceComparisonProps) {
  // Setup dishes: if multiple dishes are passed, allow switching.
  const allDishes: DishPriceComparison[] = useMemo(() => {
    if (dishes.length > 0) return dishes;
    if (rows.length > 0) {
      return [
        {
          itemName,
          servingSize: rows[0]?.servingSize || "Standard Portion (Serves 1–2)",
          rows,
        },
      ];
    }
    return [];
  }, [dishes, itemName, rows]);

  const [selectedDishIndex, setSelectedDishIndex] = useState(0);
  const [orderTypeFilter, setOrderTypeFilter] = useState<"all" | "dine-in" | "delivery">("all");

  const currentDish = allDishes[selectedDishIndex] || allDishes[0];

  // If no price data is available for this venue (e.g. live Google Places without menu sync)
  if (!currentDish || currentDish.rows.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 bg-[#16120E]/70 p-6 text-center sm:p-8 backdrop-blur-md">
        <h3 className="font-display text-base font-semibold text-white">Price Comparison</h3>
        <p className="mt-1.5 max-w-lg mx-auto text-sm text-stone-400">
          Authorized menu and live delivery platform prices for this venue are not yet connected. Khao Hatke does not scrape live checkout carts or fabricate delivery estimates.
        </p>
      </div>
    );
  }

  // Filter rows based on Dine-in vs Delivery toggle
  const filteredRows = currentDish.rows.filter((row) => {
    if (orderTypeFilter === "dine-in") return row.orderType === "dine-in" || row.orderType === "takeaway";
    if (orderTypeFilter === "delivery") return row.orderType === "delivery";
    return true;
  });

  // Calculate cheapest valid option using only complete, available rows
  const availableRows = filteredRows.filter(isRowCompleteAndAvailable);
  const sorted = [...availableRows].sort((a, b) => (a.finalPrice ?? 0) - (b.finalPrice ?? 0));
  const best = sorted[0];
  const secondBest = sorted[1];
  const savings =
    best && secondBest && best.finalPrice !== null && secondBest.finalPrice !== null
      ? secondBest.finalPrice - best.finalPrice
      : 0;

  return (
    <div className="rounded-3xl border border-white/10 bg-[#16120E]/85 p-5 sm:p-7 shadow-card backdrop-blur-xl">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-bold text-ink">
              {currentDish.itemName}
            </h3>
            {currentDish.servingSize && (
              <span className="rounded-full bg-paper-dim px-2.5 py-0.5 text-xs font-medium text-ink-soft">
                {currentDish.servingSize}
              </span>
            )}
          </div>
          {currentDish.description && (
            <p className="mt-1 text-xs text-ink-soft">{currentDish.description}</p>
          )}
        </div>

        {/* Dish switcher pills if multiple dishes are present */}
        {allDishes.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-ink-soft mr-1">Compare dish:</span>
            {allDishes.map((dish, idx) => (
              <button
                key={dish.itemName}
                type="button"
                onClick={() => setSelectedDishIndex(idx)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                  idx === selectedDishIndex
                    ? "bg-chili text-white shadow-glow-orange font-bold"
                    : "border border-white/10 bg-white/5 text-ink-soft hover:border-white/20 hover:text-ink hover:bg-white/10"
                }`}
              >
                {dish.itemName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dine-in vs Delivery Filters */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#16120E]/80 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setOrderTypeFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              orderTypeFilter === "all"
                ? "bg-white/15 text-white font-bold shadow-sm"
                : "text-ink-soft hover:text-ink hover:bg-white/5"
            }`}
          >
            All Channels ({currentDish.rows.length})
          </button>
          <button
            type="button"
            onClick={() => setOrderTypeFilter("dine-in")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              orderTypeFilter === "dine-in"
                ? "bg-white/15 text-white font-bold shadow-sm"
                : "text-ink-soft hover:text-ink hover:bg-white/5"
            }`}
          >
            <Utensils className="h-3 w-3 text-curry" /> Dine-In &amp; Takeaway
          </button>
          <button
            type="button"
            onClick={() => setOrderTypeFilter("delivery")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              orderTypeFilter === "delivery"
                ? "bg-white/15 text-white font-bold shadow-sm"
                : "text-ink-soft hover:text-ink hover:bg-white/5"
            }`}
          >
            <Bike className="h-3 w-3 text-chili" /> Delivery Apps
          </button>
        </div>

        <span className="text-xs font-medium text-ink-soft">
          Serving: <span className="text-ink font-semibold">{currentDish.servingSize}</span>
        </span>
      </div>

      {/* Best Deal Callout stub (only if valid comparison exists) */}
      {best && best.finalPrice !== null && (
        <div className="glass-card mt-4 flex flex-col gap-3 rounded-2xl border border-curry/40 bg-curry/15 p-4 shadow-glow-orange backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-curry">
                Cheapest Option
              </span>
              <span className="text-xs font-medium text-ink-soft">
                · {best.platform} ({best.orderType})
              </span>
            </div>
            <p className="price-mono text-2xl font-bold text-ink">
              {formatINR(best.finalPrice)}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-soft">
              1:1 Portion Check: Both quotes benchmark the identical <strong className="text-ink">{currentDish.servingSize}</strong>.
            </p>
          </div>

          {savings > 0 && secondBest && secondBest.finalPrice !== null && (
            <div className="text-left sm:text-right border-t border-white/10 pt-2 sm:border-0 sm:pt-0">
              <p className="text-sm font-bold text-curry">
                Save {formatINR(savings)}
              </p>
              <p className="text-xs text-ink-soft">
                vs. {secondBest.platform} ({secondBest.orderType} · {formatINR(secondBest.finalPrice)}
                {secondBest.verificationStatus === "demo_simulated" ? " · simulated model" : ""})
              </p>
              {best.orderType === "dine-in" && secondBest.orderType === "delivery" && (
                <p className="mt-0.5 text-[10px] text-curry font-medium">
                  Includes savings on ₹{secondBest.deliveryFee ?? 0} delivery &amp; packaging fees
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Desktop Table View */}
      <div className="mt-5 hidden overflow-x-auto rounded-2xl border border-white/10 bg-[#16120E]/90 shadow-card backdrop-blur-md md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-white/5 border-b border-white/10 text-xs uppercase tracking-wider text-ink-soft">
              <th className="px-4 py-3 font-semibold">Platform &amp; Channel</th>
              <th className="px-3 py-3 text-right font-semibold">Item Subtotal</th>
              <th className="px-3 py-3 text-right font-semibold">Delivery Fee</th>
              <th className="px-3 py-3 text-right font-semibold">Fees &amp; Pkg</th>
              <th className="px-3 py-3 text-right font-semibold">GST (5%)</th>
              <th className="px-3 py-3 text-right font-semibold">Discounts</th>
              <th className="px-4 py-3 text-right font-semibold">Final Payable</th>
              <th className="px-4 py-3 font-semibold">Verification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filteredRows.map((row) => {
              const isBest = best && row.platform === best.platform && row.orderType === best.orderType;

              return (
                <tr
                  key={`${row.platform}-${row.orderType}`}
                  className={isBest ? "bg-curry/10" : "hover:bg-white/5 transition-colors"}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <OrderTypeIcon type={row.orderType} />
                      <span className="font-semibold text-ink">{row.platform}</span>
                      {isBest && (
                        <span className="rounded-full bg-curry-500 px-1.5 py-0.5 text-[10px] font-bold text-paper">
                          LOWEST
                        </span>
                      )}
                    </div>
                    {row.sourceNote && (
                      <p className="mt-0.5 text-[11px] text-ink-soft">{row.sourceNote}</p>
                    )}
                  </td>

                  {/* Item Subtotal */}
                  <td className="price-mono px-3 py-3 text-right text-ink">
                    {row.itemPrice !== null ? formatINR(row.itemPrice) : "Unavailable"}
                  </td>

                  {/* Delivery Fee */}
                  <td className="price-mono px-3 py-3 text-right text-ink-soft">
                    {row.orderType === "dine-in" || row.orderType === "takeaway"
                      ? "N/A"
                      : row.deliveryFee !== null && row.deliveryFee !== undefined
                      ? formatINR(row.deliveryFee)
                      : "Unavailable"}
                  </td>

                  {/* Platform + Packaging Fees */}
                  <td className="price-mono px-3 py-3 text-right text-ink-soft">
                    {formatOtherFees(row)}
                  </td>

                  {/* Taxes */}
                  <td className="price-mono px-3 py-3 text-right text-ink-soft">
                    {row.taxes !== null && row.taxes !== undefined ? formatINR(row.taxes) : "Unavailable"}
                  </td>

                  {/* Discounts */}
                  <td className="price-mono px-3 py-3 text-right text-curry-400 font-medium">
                    {row.discount !== null && row.discount !== undefined && row.discount > 0 ? (
                      <span>
                        -{formatINR(row.discount)}
                        {row.discountCode && (
                          <span className="block text-[10px] text-ink-soft uppercase font-sans">
                            {row.discountCode}
                          </span>
                        )}
                      </span>
                    ) : row.discount === 0 ? (
                      "—"
                    ) : (
                      "Unavailable"
                    )}
                  </td>

                  {/* Final Price */}
                  <td className="price-mono px-4 py-3 text-right font-bold text-ink">
                    {row.isAvailable && row.finalPrice !== null ? (
                      <span className={isBest ? "text-orange-400 font-extrabold text-base" : ""}>
                        {formatINR(row.finalPrice)}
                      </span>
                    ) : (
                      <span className="text-xs font-normal text-chili">
                        {row.unavailableReason || "Unavailable"}
                      </span>
                    )}
                  </td>

                  {/* Verification Status & Date */}
                  <td className="px-4 py-3">
                    <VerificationBadge status={row.verificationStatus} />
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-ink-soft">
                      <Clock className="h-2.5 w-2.5" />
                      {row.lastUpdated}
                      {row.verificationStatus === "demo_simulated" ? " (Simulated)" : ""}
                    </p>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card Stack */}
      <div className="mt-4 flex flex-col gap-3 md:hidden">
        {filteredRows.map((row) => {
          const isBest = best && row.platform === best.platform && row.orderType === best.orderType;

          return (
            <div
              key={`${row.platform}-${row.orderType}`}
              className={`rounded-2xl border p-4 backdrop-blur-md ${
                isBest ? "border-curry/50 bg-[#1A1813]/90 shadow-glow-orange" : "border-white/10 bg-[#16120E]/80"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <OrderTypeIcon type={row.orderType} />
                    <h4 className="font-semibold text-ink text-sm">{row.platform}</h4>
                    {isBest && (
                      <span className="rounded-full bg-curry/20 border border-curry/40 px-2 py-0.2 text-[9px] font-bold text-curry">
                        BEST
                      </span>
                    )}
                  </div>
                  <div className="mt-1">
                    <VerificationBadge status={row.verificationStatus} />
                  </div>
                </div>

                <div className="text-right">
                  <p className="price-mono text-base font-bold text-ink">
                    {row.isAvailable && row.finalPrice !== null
                      ? formatINR(row.finalPrice)
                      : "Unavailable"}
                  </p>
                  <p className="text-[10px] text-ink-soft">
                    {row.lastUpdated}
                    {row.verificationStatus === "demo_simulated" ? " (Simulated)" : ""}
                  </p>
                </div>
              </div>

              {/* Fee Breakdown */}
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/60 pt-2.5 text-xs text-ink-soft">
                <div>
                  <span>Item Subtotal: </span>
                  <span className="price-mono font-medium text-ink">
                    {row.itemPrice !== null ? formatINR(row.itemPrice) : "Unavailable"}
                  </span>
                </div>
                <div>
                  <span>Delivery Fee: </span>
                  <span className="price-mono font-medium text-ink">
                    {row.orderType === "dine-in" || row.orderType === "takeaway"
                      ? "N/A"
                      : row.deliveryFee !== null && row.deliveryFee !== undefined
                      ? formatINR(row.deliveryFee)
                      : "Unavailable"}
                  </span>
                </div>
                <div>
                  <span>Packaging &amp; Fees: </span>
                  <span className="price-mono font-medium text-ink">
                    {formatOtherFees(row)}
                  </span>
                </div>
                <div>
                  <span>GST (5%): </span>
                  <span className="price-mono font-medium text-ink">
                    {row.taxes !== null && row.taxes !== undefined ? formatINR(row.taxes) : "Unavailable"}
                  </span>
                </div>
                {row.discount && row.discount > 0 ? (
                  <div className="col-span-2 text-orange-400 font-medium">
                    Discount applied: -{formatINR(row.discount)}{" "}
                    {row.discountCode && `(${row.discountCode})`}
                  </div>
                ) : null}
              </div>

              {row.sourceNote && (
                <p className="mt-2 text-[10px] text-ink-soft italic">{row.sourceNote}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Transparent Disclosures & Caveats */}
      <div className="mt-5 space-y-2 border-t border-line/60 pt-4 text-[11px] text-ink-soft leading-relaxed">
        <div className="flex items-start gap-1.5">
          <Info className="h-3.5 w-3.5 text-ink-soft shrink-0 mt-0.5" />
          <p>
            <strong>Variable Pricing Notice:</strong> Delivery platform fees, rain surge, distance rates (typically ₹20–₹65), and packaging charges vary depending on your live GPS delivery address, order time, and platform membership subscriptions (e.g. Swiggy One or Zomato Gold). In-store dine-in prices are sourced from verified printed menus.
          </p>
        </div>
        <p className="pl-5 text-ink-soft/80">
          Khao Hatke does not scrape live checkout carts without partner authorization. Delivery platform estimates are calculated from standard regional fee models.
        </p>
      </div>

      {/* Compare with another restaurant CTA */}
      {restaurantId && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#14100D]/90 p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-orange-400 shrink-0" />
            <span className="text-xs font-semibold text-ink">
              Compare {restaurantName ? restaurantName : "this venue"} side-by-side with another restaurant
            </span>
          </div>
          <Link
            href={`/compare?add=${encodeURIComponent(restaurantId)}`}
            className="orange-glow-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-glow-orange transition-all hover:scale-105 active:scale-95"
          >
            <span>Compare Another Restaurant →</span>
          </Link>
        </div>
      )}
    </div>
  );
}
