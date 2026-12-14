import { getPriceRows, getPopularDishes, getDishPriceComparisons } from "@/lib/data";
import type { CompareBundleItem, Feature, Restaurant } from "@/types";
import { ComparisonRestaurantHeader } from "@/components/comparison-restaurant-header";
import { ProvenanceBadge } from "@/components/cost-calculator-card";
import {
  calculateCostFromPriceRow,
  getBestApplicableDeal,
  resolvePriceProvenance,
} from "@/services/cost-calculator";
import { formatINR } from "@/lib/utils";

const FEATURE_ROWS: { feature: Feature; label: string }[] = [
  { feature: "Delivery", label: "Delivery" },
  { feature: "Dine-in", label: "Dine-in" },
  { feature: "Wifi", label: "Wi-Fi" },
  { feature: "Study Friendly", label: "Study friendly" },
  { feature: "Outdoor Seating", label: "Outdoor seating" },
];

interface ComparisonTableProps {
  restaurants: Restaurant[];
  bundles?: CompareBundleItem[];
  onRemove: (id: string) => void;
  bestValueId?: string;
}

export function ComparisonTable({
  restaurants,
  bundles,
  onRemove,
  bestValueId,
}: ComparisonTableProps) {
  const rows = restaurants.map((restaurant) => {
    const bundle = bundles?.find((b) => b.restaurant.id === restaurant.id);
    const comparisons = bundle?.priceComparisons ?? getDishPriceComparisons(restaurant.id);
    const popularDish = bundle?.menu.find((m) => m.popular) ?? bundle?.menu[0] ?? getPopularDishes(restaurant.id)[0];

    // Match price comparison to the flagship dish by name so dish name, portion, and price always align
    const matchedComparison =
      (popularDish
        ? comparisons.find(
            (c) => c.itemName.trim().toLowerCase() === popularDish.name.trim().toLowerCase()
          )
        : undefined) ?? comparisons[0];

    const priceRows = matchedComparison?.rows ?? getPriceRows(restaurant.id);
    const availableRows = priceRows.filter(
      (r) => r.isAvailable && r.itemPrice !== null && Number.isFinite(r.itemPrice)
    );

    const dineInRow = availableRows.find((r) => r.orderType === "dine-in");
    const takeawayRow = availableRows.find((r) => r.orderType === "takeaway");
    const deliveryRows = availableRows.filter((r) => r.orderType === "delivery");
    const cheapestDelivery = [...deliveryRows].sort(
      (a, b) => (a.finalPrice ?? Infinity) - (b.finalPrice ?? Infinity)
    )[0];

    const cheapest = [...availableRows].sort(
      (a, b) => (a.finalPrice ?? Infinity) - (b.finalPrice ?? Infinity)
    )[0];

    const dishName = matchedComparison?.itemName || popularDish?.name;
    const dish = dishName ? { ...(popularDish || {}), name: dishName } : undefined;
    const servingSize = matchedComparison?.servingSize || cheapest?.servingSize;
    const { deal, discountAmount } = getBestApplicableDeal(
      bundle?.deals ?? [],
      cheapest?.itemPrice ?? null
    );
    const costBreakdown = calculateCostFromPriceRow(cheapest, deal);
    const provenance = resolvePriceProvenance(cheapest);

    return {
      restaurant,
      cheapest,
      dineInRow,
      takeawayRow,
      cheapestDelivery,
      dish,
      servingSize,
      deal,
      discountAmount,
      costBreakdown,
      provenance,
    };
  });

  // Fair comparability check: identical dish name AND serving size
  const dishNames = rows.map((r) => r.dish?.name?.trim().toLowerCase()).filter(Boolean);
  const servingSizes = rows.map((r) => r.servingSize?.trim().toLowerCase()).filter(Boolean);

  const sameDishName =
    dishNames.length === rows.length &&
    dishNames.length > 1 &&
    dishNames.every((name) => name === dishNames[0]);

  const sameServingSize =
    servingSizes.length === rows.length &&
    servingSizes.length > 1 &&
    servingSizes.every((size) => size === servingSizes[0]);

  const areDishesComparable = sameDishName && sameServingSize;
  const portionMismatch = sameDishName && !sameServingSize;

  const finalPrices = rows.map((r) => r.costBreakdown.estimatedTotal ?? Infinity);
  const validFinals = finalPrices.filter((p) => Number.isFinite(p));
  const bestFinal = validFinals.length > 0 ? Math.min(...validFinals) : Infinity;
  const bestDishIndex =
    areDishesComparable && Number.isFinite(bestFinal) ? finalPrices.indexOf(bestFinal) : -1;
  const sortedFinals = [...validFinals].sort((a, b) => a - b);
  const savingsVsNextBestDish =
    areDishesComparable && sortedFinals.length > 1 && Number.isFinite(sortedFinals[1])
      ? sortedFinals[1] - sortedFinals[0]
      : 0;

  // Compare Price for Two across all selected restaurants
  const pricesForTwo = rows.map((r) =>
    r.restaurant.priceForTwo !== null && r.restaurant.priceForTwo > 0
      ? r.restaurant.priceForTwo
      : Infinity
  );
  const validPricesForTwo = pricesForTwo.filter((p) => Number.isFinite(p));
  const minPriceForTwo = validPricesForTwo.length > 0 ? Math.min(...validPricesForTwo) : Infinity;
  const sortedPricesForTwo = [...validPricesForTwo].sort((a, b) => a - b);
  const bestPriceForTwoIndex =
    validPricesForTwo.length > 1 &&
    Number.isFinite(minPriceForTwo) &&
    sortedPricesForTwo[0] !== sortedPricesForTwo[1]
      ? pricesForTwo.indexOf(minPriceForTwo)
      : -1;
  const priceForTwoSavings =
    sortedPricesForTwo.length > 1 && Number.isFinite(sortedPricesForTwo[1])
      ? sortedPricesForTwo[1] - sortedPricesForTwo[0]
      : 0;

  return (
    <div>
      {/* Mobile Card Layout */}
      <div className="space-y-4 md:hidden">
        {rows.map((r) => {
          const isBestValue = bestValueId === r.restaurant.id;
          return (
            <div
              key={r.restaurant.id}
              className={`rounded-3xl border p-4 space-y-3 bg-[#16120E]/90 ${
                isBestValue ? "border-curry/50 shadow-glow-orange" : "border-white/10"
              }`}
            >
              <ComparisonRestaurantHeader restaurant={r.restaurant} onRemove={() => onRemove(r.restaurant.id)} />
              <div className="flex items-center justify-between text-xs border-t border-white/10 pt-2.5">
                <span className="text-ink-soft">Provenance</span>
                <ProvenanceBadge status={r.provenance.status} label={r.provenance.label} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-white/5 p-2.5">
                  <span className="text-ink-soft block">Price for two</span>
                  <span className="font-bold text-ink">
                    {r.restaurant.priceForTwo ? formatINR(r.restaurant.priceForTwo) : "Unavailable"}
                  </span>
                </div>
                <div className="rounded-xl bg-white/5 p-2.5">
                  <span className="text-ink-soft block">Estimated total</span>
                  <span className="font-bold text-chili">
                    {r.costBreakdown.estimatedTotal !== null ? formatINR(r.costBreakdown.estimatedTotal) : "Unavailable"}
                  </span>
                </div>
                <div className="rounded-xl bg-white/5 p-2.5">
                  <span className="text-ink-soft block">Dine-in / Takeaway</span>
                  <span className="font-semibold text-ink">
                    {r.dineInRow?.itemPrice != null ? formatINR(r.dineInRow.itemPrice) : "Unavailable"} /{" "}
                    {r.takeawayRow?.itemPrice != null ? formatINR(r.takeawayRow.itemPrice) : "Unavailable"}
                  </span>
                </div>
                <div className="rounded-xl bg-white/5 p-2.5">
                  <span className="text-ink-soft block">Delivery</span>
                  <span className="font-semibold text-ink">
                    {r.cheapestDelivery?.itemPrice != null ? formatINR(r.cheapestDelivery.itemPrice) : "Unavailable"}
                  </span>
                </div>
              </div>
              {r.deal && (
                <p className="text-xs text-emerald-400 font-medium">
                  Active deal: {r.deal.title} (Save {formatINR(r.discountAmount)})
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Comparison Table */}
      <div className="hidden md:block overflow-x-auto rounded-3xl border border-white/10 bg-[#16120E]/90 shadow-card backdrop-blur-md">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <caption className="sr-only">Side-by-side comparison of selected restaurants</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 w-44 border-b border-white/10 bg-[#120E0B] p-3.5 text-left text-xs font-bold uppercase tracking-wider text-ink-soft"
              >
                Restaurant
              </th>
              {rows.map(({ restaurant }) => (
                <th
                  key={restaurant.id}
                  scope="col"
                  className="border-b border-l border-white/10 bg-[#1A1410]/90 p-4 text-left align-top"
                >
                  <ComparisonRestaurantHeader restaurant={restaurant} onRemove={() => onRemove(restaurant.id)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <ComparisonRow
              label="Location"
              values={rows.map((r) => `${r.restaurant.address || r.restaurant.city}${r.restaurant.distanceKm ? ` (${r.restaurant.distanceKm.toFixed(1)} km)` : ""}`)}
            />
            <ComparisonRow
              label="Rating & reviews"
              values={rows.map((r) => `⭐ ${r.restaurant.rating.toFixed(1)} (${r.restaurant.reviewCount.toLocaleString("en-IN")} reviews)`)}
            />
            <ComparisonRow label="Cuisine" values={rows.map((r) => r.restaurant.cuisines.join(", "))} />
            <ComparisonRow
              label="Price for two"
              values={rows.map((r) =>
                r.restaurant.priceForTwo !== null && r.restaurant.priceForTwo > 0
                  ? formatINR(r.restaurant.priceForTwo)
                  : "Unavailable"
              )}
              bestIndex={bestPriceForTwoIndex}
              badgeText="Lowest"
            />
            <ComparisonRow
              label="Dish & portion"
              values={rows.map((r) =>
                r.dish
                  ? `${r.dish.name}${r.servingSize ? ` (${r.servingSize})` : ""}`
                  : "Unavailable"
              )}
            />
            <ComparisonRow
              label="Dine-in price"
              values={rows.map((r) =>
                r.dineInRow?.itemPrice != null ? formatINR(r.dineInRow.itemPrice) : "Unavailable"
              )}
            />
            <ComparisonRow
              label="Takeaway price"
              values={rows.map((r) =>
                r.takeawayRow?.itemPrice != null ? formatINR(r.takeawayRow.itemPrice) : "Unavailable"
              )}
            />
            <ComparisonRow
              label="Delivery price"
              values={rows.map((r) =>
                r.cheapestDelivery?.itemPrice != null
                  ? `${formatINR(r.cheapestDelivery.itemPrice)} (${r.cheapestDelivery.platform})`
                  : "Unavailable"
              )}
            />
            <ComparisonRow
              label="Packaging charge"
              values={rows.map((r) => {
                const pkg = r.cheapestDelivery?.packagingFee ?? r.takeawayRow?.packagingFee;
                if (pkg === null || pkg === undefined) return "Unavailable";
                return pkg > 0 ? formatINR(pkg) : "₹0";
              })}
            />
            <ComparisonRow
              label="Delivery charge"
              values={rows.map((r) => {
                if (!r.cheapestDelivery) return "Unavailable";
                const fee = r.cheapestDelivery.deliveryFee;
                if (fee === null || fee === undefined) return "Unavailable";
                return fee > 0 ? formatINR(fee) : "Free delivery";
              })}
            />
            <ComparisonRow
              label="Taxes & fees"
              values={rows.map((r) => {
                const taxes = r.cheapest?.taxes;
                const plat = r.cheapest?.platformFee;
                if ((taxes === null || taxes === undefined) && (plat === null || plat === undefined)) {
                  return "Unavailable";
                }
                const sum = (typeof taxes === "number" ? taxes : 0) + (typeof plat === "number" ? plat : 0);
                return sum > 0 ? formatINR(sum) : "₹0";
              })}
            />
            <ComparisonRow
              label="Active deals"
              values={rows.map((r) =>
                r.deal
                  ? `${r.deal.title} (−${formatINR(r.discountAmount)})`
                  : "No active deals"
              )}
            />
            <ComparisonRow
              label="Estimated total"
              values={rows.map((r) =>
                r.costBreakdown.estimatedTotal !== null
                  ? `${formatINR(r.costBreakdown.estimatedTotal)} (${r.provenance.label})`
                  : "Unavailable"
              )}
              bestIndex={bestDishIndex}
              badgeText="Best"
            />
            <tr className="border-t border-white/10">
              <th
                scope="row"
                className="sticky left-0 z-10 w-44 bg-[#120E0B] p-3.5 text-left text-xs font-semibold text-ink-soft"
              >
                Price provenance
              </th>
              {rows.map((r) => (
                <td key={r.restaurant.id} className="border-l border-white/10 p-3.5 align-top text-xs">
                  <ProvenanceBadge
                    status={r.provenance.status}
                    label={r.provenance.label}
                    title={`Source: ${r.provenance.source} · ${r.provenance.freshness.freshnessLabel}`}
                  />
                  <span className="mt-1 block text-[11px] text-ink-soft/80">
                    {r.provenance.source} · {r.provenance.freshness.freshnessLabel}
                  </span>
                </td>
              ))}
            </tr>

            {FEATURE_ROWS.map(({ feature, label }) => (
              <ComparisonRow
                key={feature}
                label={label}
                values={rows.map((r) => (r.restaurant.features.includes(feature) ? "✓ Yes" : "— No"))}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Actionable Savings / Comparison Summary Banner */}
      {rows.length > 1 && areDishesComparable && savingsVsNextBestDish > 0 && Number.isFinite(bestFinal) && (
        <div className="glass-card mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-curry/40 bg-curry/15 px-5 py-3.5 shadow-glow-orange">
          <p className="text-sm font-bold text-curry">🟢 Best estimated total: {formatINR(bestFinal)}</p>
          <p className="text-sm font-semibold text-curry">
            💰 Saves {formatINR(savingsVsNextBestDish)} vs. the next best option for {rows[0]?.dish?.name}.
          </p>
        </div>
      )}

      {rows.length > 1 && portionMismatch && (
        <div className="glass-card mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3.5 backdrop-blur-md">
          <p className="text-xs text-amber-300">
            ⚖️ <strong>Portion Variance Notice:</strong> Compared venues offer {rows[0]?.dish?.name}, but portion sizes differ ({rows.map((r) => `${r.restaurant.name}: ${r.servingSize || "Unspecified portion"}`).join(" vs. ")}). Direct per-item price comparisons are withheld to keep comparisons fair.
          </p>
        </div>
      )}

      {rows.length > 1 && !areDishesComparable && Number.isFinite(minPriceForTwo) && bestPriceForTwoIndex >= 0 && (
        <div className="glass-card mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-curry/40 bg-curry/15 px-5 py-3.5 shadow-glow-orange">
          <p className="text-sm font-bold text-curry">
            🏆 Lowest Price for Two: {rows[bestPriceForTwoIndex]?.restaurant.name} ({formatINR(minPriceForTwo)})
          </p>
          {priceForTwoSavings > 0 && (
            <p className="text-sm font-semibold text-curry">
              💰 Saves {formatINR(priceForTwoSavings)} compared to the next option.
            </p>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-ink-soft">
        Prices are not live real-time aggregator quotes. Unavailable fees are never counted as ₹0, and records older than 90 days or missing verification metadata are downgraded from Verified.
      </p>
    </div>
  );
}

function ComparisonRow({
  label,
  values,
  bestIndex,
  badgeText = "Best",
}: {
  label: string;
  values: string[];
  bestIndex?: number;
  badgeText?: string;
}) {
  return (
    <tr className="border-t border-white/10">
      <th
        scope="row"
        className="sticky left-0 z-10 w-44 bg-[#120E0B] p-3.5 text-left text-xs font-semibold text-ink-soft"
      >
        {label}
      </th>
      {values.map((v, i) => (
        <td
          key={i}
          className={`border-l border-white/10 p-3.5 align-top text-sm ${
            i === bestIndex ? "bg-curry/15 font-bold text-curry" : "text-ink"
          }`}
        >
          {v}
          {i === bestIndex && (
            <span className="ml-1.5 inline-block rounded-full bg-curry/20 px-1.5 py-0.5 text-[10px] font-bold text-curry">
              ({badgeText})
            </span>
          )}
        </td>
      ))}
    </tr>
  );
}
