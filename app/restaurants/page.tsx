"use client";

import { useMemo, useState } from "react";
import { SearchBar } from "@/components/search-bar";
import { FilterPanel } from "@/components/filter-panel";
import { FilterDrawer, FilterDrawerTrigger } from "@/components/filter-drawer";
import { SortDropdown } from "@/components/sort-dropdown";
import { RestaurantGrid } from "@/components/restaurant-grid";
import { getRestaurants } from "@/lib/data";
import {
  filterRestaurants,
  searchRestaurants,
  sortRestaurants,
  countActiveFilters,
} from "@/services/restaurant-search";
import { emptyFilters, type RestaurantFilters, type SortKey } from "@/types";

export default function RestaurantsPage() {
  const allRestaurants = useMemo(() => getRestaurants(), []);

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<RestaurantFilters>(emptyFilters);
  const [sortKey, setSortKey] = useState<SortKey>("recommended");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const results = useMemo(() => {
    const searched = searchRestaurants(allRestaurants, query);
    const filtered = filterRestaurants(searched, filters);
    return sortRestaurants(filtered, sortKey);
  }, [allRestaurants, query, filters, sortKey]);

  const activeFilterCount = countActiveFilters(filters);

  function clearFilters() {
    setFilters(emptyFilters);
    setQuery("");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Discover places worth eating at.
        </h1>
        <p className="mt-2 text-ink-soft">
          Compare restaurants, prices, ratings and deals to find what fits you best.
        </p>
      </div>

      <div className="mt-6 max-w-3xl">
        <SearchBar value={query} onValueChange={setQuery} />
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-ink">{results.length}</span>{" "}
          {results.length === 1 ? "place" : "places"} found
        </p>
        <div className="flex items-center gap-2">
          <FilterDrawerTrigger activeCount={activeFilterCount} onClick={() => setDrawerOpen(true)} />
          <SortDropdown value={sortKey} onChange={setSortKey} />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-line bg-white/50 p-5">
            <FilterPanel filters={filters} onChange={setFilters} />
          </div>
        </aside>

        <div>
          <RestaurantGrid restaurants={results} onClearFilters={clearFilters} />
        </div>
      </div>

      <FilterDrawer open={drawerOpen} onOpenChange={setDrawerOpen} activeCount={activeFilterCount}>
        <FilterPanel filters={filters} onChange={setFilters} />
      </FilterDrawer>
    </div>
  );
}
