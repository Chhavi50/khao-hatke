"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { FilterPanel } from "@/components/filter-panel";
import { FilterChips } from "@/components/filter-chips";
import { RestaurantGrid } from "@/components/restaurant-grid";
import { RestaurantMapWrapper } from "@/components/restaurant-map-wrapper";
import type { DiscoveryViewMode } from "@/components/use-restaurant-discovery";
import type { Restaurant, RestaurantFilters } from "@/types";

interface RestaurantPaginationProps {
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

function RestaurantPagination({
  page,
  totalPages,
  totalCount,
  onPageChange,
}: RestaurantPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#16120E]/80 px-4 py-3 text-xs text-ink-soft"
    >
      <span>
        Page <strong className="text-ink">{page}</strong> of{" "}
        <strong className="text-ink">{totalPages}</strong> ({totalCount} total)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-semibold text-ink transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
          <button
            key={pNum}
            type="button"
            onClick={() => onPageChange(pNum)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              pNum === page
                ? "bg-chili text-white shadow-glow-orange"
                : "border border-white/10 bg-white/5 text-ink-soft hover:bg-white/10 hover:text-ink"
            }`}
          >
            {pNum}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-semibold text-ink transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}

interface RestaurantDiscoveryViewsProps {
  viewMode: DiscoveryViewMode;
  onViewModeChange: (mode: DiscoveryViewMode) => void;
  restaurants: Restaurant[];
  mappedResults: Restaurant[];
  filters: RestaurantFilters;
  onFiltersChange: (filters: RestaurantFilters) => void;
  availableAreas: string[];
  userLocation: { lat: number; lng: number } | null;
  currentCityCenter: { lat: number; lng: number };
  activeRestaurantId: string | null;
  onSelectRestaurant: (id: string | null) => void;
  query: string;
  searchError: string | null;
  isLoading: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onClearAll: () => void;
  onSelectSuggestion: (suggestion: string) => void;
}

export function RestaurantDiscoveryViews({
  viewMode,
  onViewModeChange,
  restaurants,
  mappedResults,
  filters,
  onFiltersChange,
  availableAreas,
  userLocation,
  currentCityCenter,
  activeRestaurantId,
  onSelectRestaurant,
  query,
  searchError,
  isLoading,
  page,
  totalPages,
  totalCount,
  onPageChange,
  onClearAll,
  onSelectSuggestion,
}: RestaurantDiscoveryViewsProps) {
  const resultsColumn = (
    <div>
      {searchError ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-16 text-center backdrop-blur-md">
          <span className="text-3xl">🔍</span>
          <h3 className="mt-3 font-display text-lg font-bold text-ink">{searchError}</h3>
          <p className="mt-1 text-xs text-ink-soft">Please enter a valid restaurant, cuisine, or dish name.</p>
          <button
            type="button"
            className="orange-glow-btn mt-4 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
            onClick={onClearAll}
          >
            Reset Search
          </button>
        </div>
      ) : isLoading ? (
        <div
          className={
            viewMode === "split"
              ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
              : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          }
          aria-label="Loading restaurants"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-3xl border border-white/10 bg-[#16120E]/75 p-4"
            >
              <div className="h-40 w-full rounded-2xl bg-white/5" />
              <div className="mt-4 h-5 w-2/3 rounded bg-white/10" />
              <div className="mt-2 h-3.5 w-1/2 rounded bg-white/5" />
              <div className="mt-6 h-8 w-full rounded-xl bg-white/5" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <RestaurantGrid
            restaurants={restaurants}
            onClearFilters={onClearAll}
            activeRestaurantId={activeRestaurantId}
            onHoverRestaurant={onSelectRestaurant}
            layout={viewMode === "split" ? "split" : "grid"}
            searchQuery={query}
            onSelectSuggestion={onSelectSuggestion}
          />
          <RestaurantPagination
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );

  const filterSidebar = (
    <aside className="hidden lg:block">
      <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-xl">
        <FilterPanel
          filters={filters}
          onChange={onFiltersChange}
          hasUserLocation={Boolean(userLocation)}
          availableAreas={availableAreas}
        />
      </div>
    </aside>
  );

  return (
    <div className="mt-6">
      <FilterChips filters={filters} onChange={onFiltersChange} />

      {viewMode === "map" ? (
        <div className="mt-4 flex flex-col gap-4">
          <RestaurantMapWrapper
            restaurants={mappedResults}
            activeRestaurantId={activeRestaurantId}
            onSelectRestaurant={onSelectRestaurant}
            userLocation={userLocation}
            cityCenter={currentCityCenter}
            className="h-[600px] w-full"
          />
          {mappedResults.length === 0 && !isLoading && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#18130E]/60 p-6 text-center">
              <p className="text-sm font-medium text-ink-soft">
                {restaurants.length > 0
                  ? "None of the matching restaurants currently have verified map coordinates in MongoDB."
                  : "No restaurants with verified coordinates match the current filters."}
              </p>
              {restaurants.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onViewModeChange("grid")}
                  className="orange-glow-btn mt-3 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
                >
                  Switch to Grid View ({restaurants.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="orange-glow-btn mt-3 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
                >
                  Clear Filters &amp; Search
                </button>
              )}
            </div>
          )}
        </div>
      ) : viewMode === "split" ? (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr_420px]">
          {filterSidebar}
          {resultsColumn}
          <aside className="hidden lg:block">
            <div className="sticky top-24 flex flex-col gap-2">
              <RestaurantMapWrapper
                restaurants={mappedResults}
                activeRestaurantId={activeRestaurantId}
                onSelectRestaurant={onSelectRestaurant}
                userLocation={userLocation}
                cityCenter={currentCityCenter}
                className="h-[620px] w-full"
              />
              <p className="px-1 text-[11px] text-ink-soft">
                {mappedResults.length > 0
                  ? "Click pins to view highlights • Hover cards to locate"
                  : "Map pins appear for restaurants with verified MongoDB coordinates."}
              </p>
            </div>
          </aside>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
          {filterSidebar}
          {resultsColumn}
        </div>
      )}
    </div>
  );
}
