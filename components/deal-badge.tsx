import { formatINR } from "@/lib/utils";

interface DealBadgeProps {
  listedPrice: number;
  bestPrice: number;
}

/**
 * Renders the signature "ticket stub" price comparison — a struck-through
 * listed price next to the best price, with a savings tag styled like a
 * torn coupon edge.
 */
export function DealBadge({ listedPrice, bestPrice }: DealBadgeProps) {
  const savings = listedPrice - bestPrice;
  if (savings <= 0) {
    return (
      <div className="price-mono text-lg font-semibold text-ink">{formatINR(bestPrice)}</div>
    );
  }

  return (
    <div className="flex items-end gap-2">
      <div className="flex items-baseline gap-1.5">
        <span className="price-mono text-xs text-ink-soft line-through decoration-chili/60">
          {formatINR(listedPrice)}
        </span>
        <span className="price-mono text-lg font-bold text-ink">{formatINR(bestPrice)}</span>
      </div>
      <span className="ticket-stub inline-flex items-center bg-curry-50 px-2 py-0.5 text-[11px] font-bold text-curry-600">
        Save {formatINR(savings)}
      </span>
    </div>
  );
}
