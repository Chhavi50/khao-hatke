import type { Deal, Restaurant } from "@/types";
import { DealCard } from "@/components/deal-card";
import { Button } from "@/components/ui/button";

interface DealGridProps {
  deals: Deal[];
  restaurantsById: Map<string, Restaurant>;
  bestDealId?: string;
  onClearFilters?: () => void;
}

export function DealGrid({ deals, restaurantsById, bestDealId, onClearFilters }: DealGridProps) {
  if (deals.length === 0) {
    return (
      <div className="glass-card flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
        <span className="text-4xl">🏷️</span>
        <h3 className="mt-4 font-display text-xl font-bold text-ink">No hatke deals here yet.</h3>
        <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
          Try another category or clear your filters.
        </p>
        {onClearFilters && (
          <button
            type="button"
            className="orange-glow-btn mt-5 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
            onClick={onClearFilters}
          >
            Clear Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {deals.map((deal) => {
        const restaurant = restaurantsById.get(deal.restaurantId);
        if (!restaurant) return null;
        return (
          <DealCard key={deal.id} deal={deal} restaurant={restaurant} highlightBest={deal.id === bestDealId} />
        );
      })}
    </div>
  );
}
