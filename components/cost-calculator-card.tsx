"use client";

import { useState } from "react";
import { Calculator, CheckCircle2, AlertCircle, HelpCircle, Utensils, ShoppingBag, Bike } from "lucide-react";
import type { CompareBundleItem, OrderType, PriceProvenanceStatus } from "@/types";
import {
  calculateCostFromPriceRow,
  getBestApplicableDeal,
  resolvePriceProvenance,
} from "@/services/cost-calculator";
import { formatINR } from "@/lib/utils";

interface CostCalculatorCardProps {
  bundles: CompareBundleItem[];
}

export function ProvenanceBadge({
  status,
  label,
  title,
}: {
  status: PriceProvenanceStatus;
  label?: string;
  title?: string;
}) {
  switch (status) {
    case "verified":
      return (
        <span
          title={title || "Verified from restaurant menu or manual confirmation"}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"
        >
          <CheckCircle2 className="h-3 w-3" /> {label || "Verified"}
        </span>
      );
    case "estimated":
      return (
        <span
          title={title || "Estimated cost based on known pricing data"}
          className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
        >
          <HelpCircle className="h-3 w-3" /> {label || "Estimated"}
        </span>
      );
    case "indicative":
      return (
        <span
          title={title || "Indicative/outdated model — not a live verified quote"}
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-stone-300"
        >
          {label || "Indicative"}
        </span>
      );
    case "unavailable":
    default:
      return (
        <span
          title={title || "Price unavailable"}
          className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300"
        >
          <AlertCircle className="h-3 w-3" /> {label || "Unavailable"}
        </span>
      );
  }
}

export function CostCalculatorCard({ bundles }: CostCalculatorCardProps) {
  const [channel, setChannel] = useState<OrderType>("delivery");

  if (bundles.length === 0) return null;

  const channels: { key: OrderType; label: string; icon: typeof Utensils }[] = [
    { key: "dine-in", label: "Dine-in", icon: Utensils },
    { key: "takeaway", label: "Takeaway", icon: ShoppingBag },
    { key: "delivery", label: "Delivery", icon: Bike },
  ];

  return (
    <section
      aria-label="Transparent Cost Calculator"
      className="rounded-3xl border border-white/10 bg-[#16120E]/85 p-5 sm:p-6 shadow-card backdrop-blur-md space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <Calculator className="h-4.5 w-4.5 text-chili" />
            <span>Transparent Cost Breakdown</span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            Estimated total = Item subtotal + known taxes + packaging + delivery − active discounts. Missing fees are excluded, never counted as ₹0.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#100C09] p-1">
          {channels.map((ch) => {
            const Icon = ch.icon;
            const active = channel === ch.key;
            return (
              <button
                key={ch.key}
                type="button"
                onClick={() => setChannel(ch.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-gradient-to-r from-chili to-amber-500 text-white shadow-glow-orange"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{ch.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {bundles.map((bundle) => {
          const flagship = bundle.priceComparisons[0];
          const matchingRows = (flagship?.rows || []).filter(
            (r) => r.orderType === channel && r.isAvailable && r.itemPrice !== null
          );
          const selectedRow = [...matchingRows].sort(
            (a, b) => (a.finalPrice ?? Infinity) - (b.finalPrice ?? Infinity)
          )[0];

          const { deal, discountAmount } = getBestApplicableDeal(
            bundle.deals,
            selectedRow?.itemPrice ?? null
          );
          const breakdown = calculateCostFromPriceRow(selectedRow, deal);
          const provenance = resolvePriceProvenance(selectedRow);

          return (
            <div
              key={bundle.restaurant.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#120E0B]/90 p-4 space-y-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink">
                      {bundle.restaurant.name}
                    </h3>
                    <p className="text-[11px] text-ink-soft">
                      {flagship ? `${flagship.itemName} (${flagship.servingSize})` : "No dish breakdown"}
                    </p>
                  </div>
                  <ProvenanceBadge
                    status={provenance.status}
                    label={provenance.label}
                    title={`Source: ${provenance.source}${provenance.lastUpdatedAt ? ` · Updated ${provenance.lastUpdatedAt}` : ""} · ${provenance.freshness.freshnessLabel}`}
                  />
                </div>

                {breakdown.isAvailable && breakdown.itemSubtotal !== null ? (
                  <div className="mt-3 space-y-1.5 text-xs border-t border-white/10 pt-3">
                    <div className="flex justify-between text-ink-soft">
                      <span>Item subtotal ({selectedRow?.platform})</span>
                      <span className="price-mono text-ink">{formatINR(breakdown.itemSubtotal)}</span>
                    </div>

                    {breakdown.includedCharges.map((charge) => (
                      <div key={charge.label} className="flex justify-between text-ink-soft">
                        <span>+ {charge.label}</span>
                        <span className="price-mono text-ink">{formatINR(charge.amount)}</span>
                      </div>
                    ))}

                    {breakdown.applicableDiscount > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>
                          − Deal discount{deal ? ` (${deal.title.slice(0, 22)})` : ""}
                        </span>
                        <span className="price-mono">−{formatINR(breakdown.applicableDiscount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-ink">
                      <span>{breakdown.isEstimated ? "Estimated total" : "Verified total"}</span>
                      <span className="price-mono text-chili">
                        {breakdown.estimatedTotal !== null ? formatINR(breakdown.estimatedTotal) : "Unavailable"}
                      </span>
                    </div>

                    {discountAmount > 0 && deal && (
                      <p className="text-[10px] text-emerald-400/90">
                        Includes {deal.couponCode ? `code ${deal.couponCode}` : deal.platform} discount
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-3 text-xs text-ink-soft">
                    No {channel} pricing data available for this restaurant.
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 pt-2.5 text-[11px] text-ink-soft space-y-1">
                {breakdown.excludedCharges.length > 0 && (
                  <p className="text-amber-300/90">
                    Excluded (unavailable): {breakdown.excludedCharges.join(", ")}
                  </p>
                )}
                <p className="text-ink-soft/75">
                  Source: {provenance.source}
                  {provenance.lastUpdatedAt ? ` · ${provenance.lastUpdatedAt}` : ""} ({provenance.freshness.freshnessLabel})
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
