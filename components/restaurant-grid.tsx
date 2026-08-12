import type { Restaurant } from "@/types";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";

interface RestaurantGridProps {
  restaurants: Restaurant[];
  onClearFilters?: () => void;
}

export function RestaurantGrid({ restaurants, onClearFilters }: RestaurantGridProps) {
  if (restaurants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/50 px-6 py-20 text-center">
        <span className="text-4xl">🍽️</span>
        <h3 className="mt-4 font-display text-xl font-bold text-ink">Hmm... nothing hatke here.</h3>
        <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
          Try changing your filters or searching for something else.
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
      {restaurants.map((r) => (
        <RestaurantCard key={r.id} restaurant={r} />
      ))}
    </div>
  );
}
