import { formatINR } from "@/lib/utils";

interface DealBadgeProps {
  listedPrice?: number | null;
  bestPrice?: number | null;
}

/**
 * Renders the signature "ticket stub" price comparison — a struck-through
 * listed price next to the best price, with a savings tag styled like a
 * torn coupon edge.
 */
export function DealBadge({ listedPrice, bestPrice }: DealBadgeProps) {
  if (
    bestPrice === null ||
    bestPrice === undefined ||
    !Number.isFinite(bestPrice) ||
    bestPrice <= 0
  ) {
    return null;
  }

  const hasListed =
    listedPrice !== null &&
    listedPrice !== undefined &&
    Number.isFinite(listedPrice) &&
    listedPrice > bestPrice;

  if (!hasListed) {
    return (
      <div className="price-mono text-lg font-semibold text-ink">{formatINR(bestPrice)}</div>
    );
  }

  const savings = listedPrice - bestPrice;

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
