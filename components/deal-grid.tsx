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
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/50 px-6 py-20 text-center">
        <span className="text-4xl">🏷️</span>
        <h3 className="mt-4 font-display text-xl font-bold text-ink">No hatke deals here yet.</h3>
        <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
          Try another category or clear your filters.
        </p>
        {onClearFilters && (
          <Button variant="outline" size="sm" className="mt-5" onClick={onClearFilters}>
            Clear filters
          </Button>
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
