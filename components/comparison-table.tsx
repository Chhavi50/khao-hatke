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
    const dish = getPopularDishes(restaurant.id)[0];
    return { restaurant, cheapest, dish };
  });

  const dishNames = rows.map((r) => r.dish?.name?.trim().toLowerCase()).filter(Boolean);
  const areDishesComparable =
    dishNames.length === rows.length &&
    dishNames.length > 1 &&
    dishNames.every((name) => name === dishNames[0]);

  const finalPrices = rows.map((r) => r.cheapest?.finalPrice ?? Infinity);
  const validFinals = finalPrices.filter((p) => Number.isFinite(p));
  const bestFinal = validFinals.length > 0 ? Math.min(...validFinals) : Infinity;
  const bestIndex = areDishesComparable && Number.isFinite(bestFinal) ? finalPrices.indexOf(bestFinal) : -1;
  const sortedFinals = [...validFinals].sort((a, b) => a - b);
  const savingsVsNextBest =
    areDishesComparable && sortedFinals.length > 1 && Number.isFinite(sortedFinals[1])
      ? sortedFinals[1] - sortedFinals[0]
      : 0;

  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white/60">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <caption className="sr-only">Side-by-side comparison of selected restaurants</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 w-32 border-b border-line bg-paper-dim p-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft"
              >
                Restaurant
              </th>
              {rows.map(({ restaurant }) => (
                <th
                  key={restaurant.id}
                  scope="col"
                  className="border-b border-l border-line bg-white/60 p-3 text-left align-top"
                >
                  <ComparisonRestaurantHeader restaurant={restaurant} onRemove={() => onRemove(restaurant.id)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <ComparisonRow label="Rating" values={rows.map((r) => `⭐ ${r.restaurant.rating.toFixed(1)}`)} />
            <ComparisonRow
              label="Reviews"
              values={rows.map((r) => r.restaurant.reviewCount.toLocaleString("en-IN"))}
            />
            <ComparisonRow label="Cuisine" values={rows.map((r) => r.restaurant.cuisines.join(", "))} />
            <ComparisonRow
              label="Price for two"
              values={rows.map((r) =>
                r.restaurant.priceForTwo !== null && r.restaurant.priceForTwo > 0
                  ? formatINR(r.restaurant.priceForTwo)
                  : "Unavailable"
              )}
            />
            <ComparisonRow
              label="Distance"
              values={rows.map((r) =>
                r.restaurant.distanceKm !== null && r.restaurant.distanceKm !== undefined
                  ? `${r.restaurant.distanceKm.toFixed(1)} km`
                  : "Unavailable"
              )}
            />
            <ComparisonRow
              label="Best deal"
              values={rows.map((r) =>
                r.cheapest && r.cheapest.finalPrice !== null
                  ? `${r.dish ? r.dish.name + ": " : ""}${formatINR(r.cheapest.finalPrice)} (${r.cheapest.orderType})`
                  : "—"
              )}
              bestIndex={bestIndex}
            />
            <ComparisonRow
              label="Dish savings"
              values={rows.map((r) => {
                const lp = r.restaurant.listedPrice;
                const bp = r.restaurant.bestPrice;
                return lp !== null && bp !== null && lp > 0 && bp > 0 && lp > bp
                  ? formatINR(lp - bp)
                  : "—";
              })}
            />
            <ComparisonRow label="Popular dish" values={rows.map((r) => r.dish?.name ?? "—")} />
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

      {rows.length > 1 && areDishesComparable && savingsVsNextBest > 0 && Number.isFinite(bestFinal) && (
        <div className="ticket-stub mt-4 flex flex-wrap items-center justify-between gap-2 bg-curry-50 px-4 py-3">
          <p className="text-sm font-bold text-curry-600">🟢 Best price: {formatINR(bestFinal)}</p>
          <p className="text-sm font-semibold text-curry-600">
            💰 You save {formatINR(savingsVsNextBest)} vs. the next best option for {rows[0]?.dish?.name}.
          </p>
        </div>
      )}

      {rows.length > 1 && !areDishesComparable && (
        <div className="ticket-stub mt-4 flex flex-wrap items-center justify-between gap-2 bg-paper-dim px-4 py-3 border border-line">
          <p className="text-xs text-ink-soft">
            ℹ️ Each restaurant&apos;s best deal reflects its own flagship dish. Direct price comparisons and itemized savings are calculated within each restaurant&apos;s details page.
          </p>
        </div>
      )}

      <p className="mt-3 text-xs text-ink-soft">
        Prices reflect verified in-store benchmarks and simulated delivery estimates. Live aggregator delivery fees vary by location.
      </p>
    </div>
  );
}

function ComparisonRow({
  label,
  values,
  bestIndex,
}: {
  label: string;
  values: string[];
  bestIndex?: number;
}) {
  return (
    <tr className="border-t border-line">
      <th
        scope="row"
        className="sticky left-0 z-10 w-32 bg-paper-dim p-3 text-left text-xs font-semibold text-ink-soft"
      >
        {label}
      </th>
      {values.map((v, i) => (
        <td
          key={i}
          className={`border-l border-line p-3 align-top text-sm ${
            i === bestIndex ? "bg-curry-50 font-bold text-curry-600" : "text-ink"
          }`}
        >
          {v}
          {i === bestIndex && <span className="ml-1.5 text-xs font-bold text-curry-600">(Best)</span>}
        </td>
      ))}
    </tr>
  );
}
