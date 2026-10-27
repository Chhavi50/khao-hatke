import { getPriceRows, getPopularDishes } from "@/lib/data";
import type { Feature, Restaurant } from "@/types";
import { ComparisonRestaurantHeader } from "@/components/comparison-restaurant-header";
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
  onRemove: (id: string) => void;
}

export function ComparisonTable({ restaurants, onRemove }: ComparisonTableProps) {
  const rows = restaurants.map((restaurant) => {
    const priceRows = getPriceRows(restaurant.id);
    const availableRows = priceRows.filter(
      (r) => r.isAvailable && r.finalPrice !== null && Number.isFinite(r.finalPrice)
    );
    const cheapest = [...availableRows].sort(
      (a, b) => (a.finalPrice ?? Infinity) - (b.finalPrice ?? Infinity)
    )[0];
    const dineInRow = availableRows.find(
      (r) => r.orderType === "dine-in" || r.orderType === "takeaway"
    );
    const deliveryRows = availableRows.filter((r) => r.orderType === "delivery");
    const cheapestDelivery = [...deliveryRows].sort(
      (a, b) => (a.finalPrice ?? Infinity) - (b.finalPrice ?? Infinity)
    )[0];
    const dish = getPopularDishes(restaurant.id)[0];
    return {
      restaurant,
      cheapest,
      dineInRow,
      cheapestDelivery,
      dish,
    };
  });

  // Check if all restaurants happen to share the same flagship dish AND identical serving sizes
  const dishNames = rows.map((r) => r.dish?.name?.trim().toLowerCase()).filter(Boolean);
  const servingSizes = rows.map((r) => r.cheapest?.servingSize?.trim().toLowerCase()).filter(Boolean);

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

  const finalPrices = rows.map((r) => r.cheapest?.finalPrice ?? Infinity);
  const validFinals = finalPrices.filter((p) => Number.isFinite(p));
  const bestFinal = validFinals.length > 0 ? Math.min(...validFinals) : Infinity;
  const bestDishIndex = areDishesComparable && Number.isFinite(bestFinal) ? finalPrices.indexOf(bestFinal) : -1;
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
      <div className="overflow-x-auto rounded-3xl border border-white/10 bg-[#16120E]/90 shadow-card backdrop-blur-md">
        <table className="w-full min-w-[620px] border-collapse text-sm">
          <caption className="sr-only">Side-by-side comparison of selected restaurants</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 w-36 border-b border-white/10 bg-[#120E0B] p-3.5 text-left text-xs font-bold uppercase tracking-wider text-ink-soft"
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
            {/* Price For Two */}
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

            {/* Flagship Dish */}
            <ComparisonRow
              label="Flagship dish"
              values={rows.map((r) =>
                r.dish
                  ? `${r.dish.name}${r.cheapest?.servingSize ? ` (${r.cheapest.servingSize})` : ""}`
                  : "—"
              )}
            />

            {/* In-Store Dine-in / Takeaway Price */}
            <ComparisonRow
              label="In-store (Dine-in)"
              values={rows.map((r) =>
                r.dineInRow && r.dineInRow.finalPrice !== null
                  ? `${formatINR(r.dineInRow.finalPrice)} (${r.dineInRow.orderType === "takeaway" ? "Takeaway" : "Dine-in"})`
                  : "Unavailable"
              )}
            />

            {/* Delivery Platform Price */}
            <ComparisonRow
              label="Delivery (Best app)"
              values={rows.map((r) =>
                r.cheapestDelivery && r.cheapestDelivery.finalPrice !== null
                  ? `${formatINR(r.cheapestDelivery.finalPrice)} (${r.cheapestDelivery.platform}${r.cheapestDelivery.verificationStatus === "demo_simulated" ? " · Simulated" : ""})`
                  : "Unavailable"
              )}
            />

            {/* Channel Savings Difference */}
            <ComparisonRow
              label="In-store savings"
              values={rows.map((r) => {
                if (
                  r.dineInRow?.finalPrice !== null &&
                  r.dineInRow?.finalPrice !== undefined &&
                  r.cheapestDelivery?.finalPrice !== null &&
                  r.cheapestDelivery?.finalPrice !== undefined
                ) {
                  const diff = r.cheapestDelivery.finalPrice - r.dineInRow.finalPrice;
                  if (diff > 0) {
                    return `Save ${formatINR(diff)} in-store`;
                  }
                  if (diff < 0) {
                    return `Delivery is ${formatINR(Math.abs(diff))} less`;
                  }
                  return "Same price across channels";
                }
                return "Unavailable";
              })}
            />

            {/* Known Additional Fees on Delivery */}
            <ComparisonRow
              label="Known delivery fee"
              values={rows.map((r) => {
                if (!r.cheapestDelivery) return "—";
                const fee = r.cheapestDelivery.deliveryFee;
                if (fee === null || fee === undefined) return "Unavailable";
                return fee > 0 ? formatINR(fee) : "Free delivery";
              })}
            />

            {/* Lowest Overall Flagship Price */}
            <ComparisonRow
              label="Cheapest channel"
              values={rows.map((r) =>
                r.cheapest && r.cheapest.finalPrice !== null
                  ? `${formatINR(r.cheapest.finalPrice)} via ${r.cheapest.platform}`
                  : "—"
              )}
              bestIndex={bestDishIndex}
              badgeText="Best"
            />

            {/* General Restaurant Metrics */}
            <ComparisonRow label="Rating" values={rows.map((r) => `⭐ ${r.restaurant.rating.toFixed(1)}`)} />
            <ComparisonRow
              label="Reviews"
              values={rows.map((r) => r.restaurant.reviewCount.toLocaleString("en-IN"))}
            />
            <ComparisonRow label="Cuisine" values={rows.map((r) => r.restaurant.cuisines.join(", "))} />
            <ComparisonRow
              label="Distance"
              values={rows.map((r) =>
                r.restaurant.distanceKm !== null && r.restaurant.distanceKm !== undefined
                  ? `${r.restaurant.distanceKm.toFixed(1)} km`
                  : "Unavailable"
              )}
            />

            {/* Features */}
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
          <p className="text-sm font-bold text-curry">🟢 Best price: {formatINR(bestFinal)}</p>
          <p className="text-sm font-semibold text-curry">
            💰 You save {formatINR(savingsVsNextBestDish)} vs. the next best option for {rows[0]?.dish?.name}.
          </p>
        </div>
      )}

      {rows.length > 1 && portionMismatch && (
        <div className="glass-card mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3.5 backdrop-blur-md">
          <p className="text-xs text-amber-300">
            ⚖️ <strong>Portion Variance Notice:</strong> Compared venues offer {rows[0]?.dish?.name}, but portion sizes differ ({rows.map((r) => `${r.restaurant.name}: ${r.cheapest?.servingSize || "Standard portion"}`).join(" vs. ")}). Per-item direct savings claims are withheld to maintain fair baseline comparability.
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

      {rows.length > 1 && !areDishesComparable && (
        <div className="glass-card mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 backdrop-blur-md">
          <p className="text-xs text-ink-soft">
            ℹ️ Direct multi-dish price comparisons (item price, delivery fees, packaging, and taxes) are calculated for each restaurant on its detail page. Khao Hatke never fabricates missing platform prices.
          </p>
        </div>
      )}

      <p className="mt-3 text-xs text-ink-soft">
        Prices reflect verified in-store benchmarks and simulated delivery estimates. Live aggregator delivery fees vary by user address.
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
        className="sticky left-0 z-10 w-36 bg-[#120E0B] p-3.5 text-left text-xs font-semibold text-ink-soft"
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
