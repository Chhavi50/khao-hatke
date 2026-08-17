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
    const cheapest = [...priceRows].sort((a, b) => a.finalPrice - b.finalPrice)[0];
    const dish = getPopularDishes(restaurant.id)[0];
    return { restaurant, cheapest, dish };
  });

  const finalPrices = rows.map((r) => r.cheapest?.finalPrice ?? Infinity);
  const bestFinal = Math.min(...finalPrices);
  const bestIndex = finalPrices.indexOf(bestFinal);
  const sortedFinals = [...finalPrices].sort((a, b) => a - b);
  const savingsVsNextBest = sortedFinals.length > 1 && Number.isFinite(sortedFinals[1]) ? sortedFinals[1] - sortedFinals[0] : 0;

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
              values={rows.map((r) => formatINR(r.restaurant.priceForTwo))}
            />
            <ComparisonRow label="Distance" values={rows.map((r) => `${r.restaurant.distanceKm} km`)} />
            <ComparisonRow
              label="Best deal"
              values={rows.map((r) => (r.cheapest ? formatINR(r.cheapest.finalPrice) : "—"))}
              bestIndex={bestIndex}
            />
            <ComparisonRow
              label="Savings"
              values={rows.map((r) => formatINR(r.restaurant.listedPrice - r.restaurant.bestPrice))}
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

      {rows.length > 1 && savingsVsNextBest > 0 && (
        <div className="ticket-stub mt-4 flex flex-wrap items-center justify-between gap-2 bg-curry-50 px-4 py-3">
          <p className="text-sm font-bold text-curry-600">🟢 Best price: {formatINR(bestFinal)}</p>
          <p className="text-sm font-semibold text-curry-600">
            💰 You save {formatINR(savingsVsNextBest)} vs. the next best option.
          </p>
        </div>
      )}
      <p className="mt-3 text-xs text-ink-soft">Demo pricing • For product preview only</p>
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
