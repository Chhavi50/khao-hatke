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
      <div className="price-mono text-lg font-bold text-white">{formatINR(bestPrice)}</div>
    );
  }

  const savings = listedPrice - bestPrice;

  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
      <div className="flex items-baseline gap-1.5">
        <span className="price-mono text-xs text-stone-500 line-through decoration-orange-500/50">
          {formatINR(listedPrice)}
        </span>
        <span className="price-mono text-lg font-extrabold text-white">{formatINR(bestPrice)}</span>
      </div>
      <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-400 backdrop-blur-md">
        Save {formatINR(savings)}
      </span>
    </div>
  );
}
