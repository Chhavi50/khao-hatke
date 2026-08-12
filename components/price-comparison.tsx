import { formatINR } from "@/lib/utils";
import type { PriceRow } from "@/types";

interface PriceComparisonProps {
  itemName: string;
  rows: PriceRow[];
}

export function PriceComparison({ itemName, rows }: PriceComparisonProps) {
  if (rows.length === 0) return null;

  const sorted = [...rows].sort((a, b) => a.finalPrice - b.finalPrice);
  const best = sorted[0];
  const secondBest = sorted[1];
  const savings = secondBest ? secondBest.finalPrice - best.finalPrice : 0;
  const showSavings = savings > 0;

  return (
    <div className="rounded-2xl border border-line bg-white/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-ink">{itemName}</h3>
        <span className="rounded-full bg-paper-dim px-2.5 py-1 text-[11px] font-medium text-ink-soft">
          Demo pricing • For product preview only
        </span>
      </div>

      {/* Best deal callout */}
      <div className="ticket-stub mt-4 flex flex-wrap items-center justify-between gap-3 bg-curry-50 px-4 py-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-curry-600">Best deal · {best.platform}</p>
          <p className="price-mono text-2xl font-bold text-ink">{formatINR(best.finalPrice)}</p>
        </div>
        {showSavings && (
          <p className="text-sm font-semibold text-curry-600">
            Save {formatINR(savings)} compared with the next best option.
          </p>
        )}
      </div>

      {/* Table — desktop */}
      <div className="mt-5 hidden overflow-hidden rounded-xl border border-line sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-paper-dim text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-4 py-2.5 font-semibold">Platform</th>
              <th className="px-4 py-2.5 text-right font-semibold">Item</th>
              <th className="px-4 py-2.5 text-right font-semibold">Delivery</th>
              <th className="px-4 py-2.5 text-right font-semibold">Fees</th>
              <th className="px-4 py-2.5 text-right font-semibold">Discount</th>
              <th className="px-4 py-2.5 text-right font-semibold">Final Price</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={row.platform}
                className={row.platform === best.platform ? "bg-curry-50/60" : "border-t border-line"}
              >
                <td className="px-4 py-2.5 font-medium text-ink">
                  {row.platform}
                  {row.platform === best.platform && (
                    <span className="ml-2 rounded-full bg-curry-500 px-1.5 py-0.5 text-[10px] font-bold text-paper">
                      BEST
                    </span>
                  )}
                </td>
                <td className="price-mono px-4 py-2.5 text-right text-ink-soft">{formatINR(row.itemPrice)}</td>
                <td className="price-mono px-4 py-2.5 text-right text-ink-soft">{formatINR(row.deliveryFee)}</td>
                <td className="price-mono px-4 py-2.5 text-right text-ink-soft">{formatINR(row.platformFee)}</td>
                <td className="price-mono px-4 py-2.5 text-right text-ink-soft">
                  {row.discount !== 0 ? formatINR(row.discount) : "—"}
                </td>
                <td className="price-mono px-4 py-2.5 text-right font-bold text-ink">
                  {formatINR(row.finalPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards — mobile, horizontally scrollable is unnecessary at 1 col but stacks cleanly */}
      <div className="mt-5 flex flex-col gap-3 sm:hidden">
        {sorted.map((row) => (
          <div
            key={row.platform}
            className={`rounded-xl border p-3 ${
              row.platform === best.platform ? "border-curry-500 bg-curry-50/60" : "border-line"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
                {row.platform}
                {row.platform === best.platform && (
                  <span className="ml-2 rounded-full bg-curry-500 px-1.5 py-0.5 text-[10px] font-bold text-paper">
                    BEST
                  </span>
                )}
              </span>
              <span className="price-mono text-base font-bold text-ink">{formatINR(row.finalPrice)}</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-ink-soft">
              <span>Item {formatINR(row.itemPrice)}</span>
              <span>Delivery {formatINR(row.deliveryFee)}</span>
              <span>Fees {formatINR(row.platformFee)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
