import type { Restaurant } from "@/types";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";

interface RestaurantGridProps {
  restaurants: Restaurant[];
  onClearFilters?: () => void;
  activeRestaurantId?: string | null;
  onHoverRestaurant?: (id: string | null) => void;
  layout?: "grid" | "split";
}

export function RestaurantGrid({
  restaurants,
  onClearFilters,
  activeRestaurantId,
  onHoverRestaurant,
  layout = "grid",
}: RestaurantGridProps) {
  if (restaurants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/50 px-6 py-20 text-center">
        <span className="text-4xl">🍽️</span>
        <h3 className="mt-4 font-display text-xl font-bold text-ink">No restaurants found.</h3>
        <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
          Try another search or clear your filters.
        </p>
        {onClearFilters && (
          <Button variant="outline" size="sm" className="mt-5" onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
      </div>
    );
  }

  const gridClass =
    layout === "split"
      ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
      : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className={gridClass}>
      {restaurants.map((r) => {
        const isActive = r.id === activeRestaurantId;
        return (
          <div
            key={r.id}
            onMouseEnter={() => onHoverRestaurant?.(r.id)}
            onMouseLeave={() => onHoverRestaurant?.(null)}
            className={`transition-all duration-200 rounded-2xl ${
              isActive ? "ring-2 ring-curry-500 shadow-lg scale-[1.01]" : ""
            }`}
          >
            <RestaurantCard restaurant={r} />
          </div>
        );
      })}
    </div>
  );
}
