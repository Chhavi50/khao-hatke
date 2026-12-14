"use client";

import { Loader2, LayoutGrid, Columns, Map as MapIcon } from "lucide-react";
import { FilterDrawerTrigger } from "@/components/filter-drawer";
import { SortDropdown } from "@/components/sort-dropdown";
import type { DiscoveryViewMode } from "@/components/use-restaurant-discovery";
import type { SortKey } from "@/types";

interface RestaurantControlsBarProps {
  totalCount: number;
  mappedCount: number;
  unmappedCount: number;
  city: string;
  hasUserLocation: boolean;
  isLoading: boolean;
  hasSearchError: boolean;
  isSearching: boolean;
  viewMode: DiscoveryViewMode;
  onViewModeChange: (mode: DiscoveryViewMode) => void;
  activeFilterCount: number;
  onOpenFilterDrawer: () => void;
  sortKey: SortKey;
  onSortChange: (sort: SortKey) => void;
}

export function RestaurantControlsBar({
  totalCount,
  mappedCount,
  unmappedCount,
  city,
  hasUserLocation,
  isLoading,
  hasSearchError,
  isSearching,
  viewMode,
  onViewModeChange,
  activeFilterCount,
  onOpenFilterDrawer,
  sortKey,
  onSortChange,
}: RestaurantControlsBarProps) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
      <div className="flex items-center gap-2">
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-ink">{hasSearchError ? 0 : totalCount}</span>{" "}
          {totalCount === 1 && !hasSearchError ? "place" : "places"} found
          {hasUserLocation
            ? " near you"
            : city === "All Cities"
            ? " across all cities"
            : ` in ${city}`}
          {unmappedCount > 0 && viewMode !== "grid" && (
            <span className="text-xs text-ink-soft/80 block sm:inline sm:ml-1">
              ({mappedCount} with map coordinates)
            </span>
          )}
        </p>
        {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-chili" />}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center rounded-xl border border-white/10 bg-[#18130E]/80 p-0.5 text-xs font-semibold backdrop-blur-md">
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            title="Grid View (Cards only)"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all ${
              viewMode === "grid"
                ? "bg-chili text-white shadow-glow-orange font-bold"
                : "text-ink-soft hover:text-ink hover:bg-white/5"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("split")}
            title="Split View (Map & List side-by-side)"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all ${
              viewMode === "split"
                ? "bg-chili text-white shadow-glow-orange font-bold"
                : "text-ink-soft hover:text-ink hover:bg-white/5"
            }`}
          >
            <Columns className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Map &amp; List</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("map")}
            title="Map View (Full width map)"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all ${
              viewMode === "map"
                ? "bg-chili text-white shadow-glow-orange font-bold"
                : "text-ink-soft hover:text-ink hover:bg-white/5"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Map</span>
          </button>
        </div>

        <FilterDrawerTrigger activeCount={activeFilterCount} onClick={onOpenFilterDrawer} />
        <SortDropdown
          value={sortKey}
          onChange={onSortChange}
          hasUserLocation={hasUserLocation}
          isSearching={isSearching}
        />
      </div>
    </div>
  );
}
