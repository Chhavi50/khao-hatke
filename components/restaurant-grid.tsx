import type { Restaurant } from "@/types";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";

const POPULAR_SUGGESTIONS = [
  "Wood-fired Pizza",
  "Butter Chicken",
  "Burgers",
  "Cafe & Coffee",
  "Breakfast",
];

interface RestaurantGridProps {
  restaurants: Restaurant[];
  onClearFilters?: () => void;
  activeRestaurantId?: string | null;
  onHoverRestaurant?: (id: string | null) => void;
  layout?: "grid" | "split";
  searchQuery?: string;
  onSelectSuggestion?: (query: string) => void;
}

export function RestaurantGrid({
  restaurants,
  onClearFilters,
  activeRestaurantId,
  onHoverRestaurant,
  layout = "grid",
  searchQuery,
  onSelectSuggestion,
}: RestaurantGridProps) {
  if (restaurants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-16 text-center backdrop-blur-md">
        <span className="text-4xl">🍽️</span>
        <h3 className="mt-4 font-display text-xl font-bold text-ink">No restaurants found</h3>
        <p className="mt-1.5 max-w-md text-sm text-ink-soft">
          {searchQuery
            ? `No places or menu items matched "${searchQuery}" with your active filters.`
            : "No places match the selected filters. Try broadening your criteria."}
        </p>

        {onSelectSuggestion && (
          <div className="mt-5 flex flex-col items-center gap-2">
            <span className="text-xs font-semibold text-ink-soft">Try searching for a popular craving:</span>
            <div className="flex flex-wrap justify-center gap-2 max-w-lg">
              {POPULAR_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onSelectSuggestion(suggestion)}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-stone-300 transition-all hover:border-chili/50 hover:bg-white/10 hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {onClearFilters && (
          <button
            type="button"
            className="orange-glow-btn mt-6 rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-glow-orange transition-all hover:scale-105 active:scale-95"
            onClick={onClearFilters}
          >
            Clear Filters &amp; Search
          </button>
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
            className={`transition-all duration-300 rounded-3xl ${
              isActive ? "ring-2 ring-chili shadow-glow-orange scale-[1.01]" : ""
            }`}
          >
            <RestaurantCard restaurant={r} />
          </div>
        );
      })}
    </div>
  );
}
