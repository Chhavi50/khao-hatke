"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SearchBar } from "@/components/search-bar";
import { FilterPanel } from "@/components/filter-panel";
import { FilterChips } from "@/components/filter-chips";
import { FilterDrawer, FilterDrawerTrigger } from "@/components/filter-drawer";
import { SortDropdown } from "@/components/sort-dropdown";
import { RestaurantGrid } from "@/components/restaurant-grid";
import { RestaurantMapWrapper } from "@/components/restaurant-map-wrapper";
import { NearbyLocationBar } from "@/components/nearby-location-bar";
import { DataSourceBadge } from "@/components/data-source-badge";
import { getRestaurants, registerDynamicRestaurants } from "@/lib/data";
import { calculateHaversineDistance } from "@/lib/utils";
import { CITY_COORDINATES } from "@/services/places-provider";
import {
  filterRestaurants,
  searchRestaurants,
  sortRestaurants,
  countActiveFilters,
  parseDiscoveryStateFromUrl,
  serializeDiscoveryStateToUrl,
  validateSearchQuery,
} from "@/services/restaurant-search";
import {
  emptyFilters,
  type ListingSource,
  type Restaurant,
  type RestaurantFilters,
  type SortKey,
} from "@/types";
import { Loader2, RefreshCw, LayoutGrid, Columns, Map as MapIcon } from "lucide-react";

export default function RestaurantsPage() {
  const initialLocal = useMemo(() => getRestaurants(), []);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(initialLocal);
  const [city, setCity] = useState("Chandigarh");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<RestaurantFilters>(emptyFilters);
  const [sortKey, setSortKey] = useState<SortKey>("recommended");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Phase D: Map & Location State
  const [viewMode, setViewMode] = useState<"grid" | "split" | "map">("split");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [activeRestaurantId, setActiveRestaurantId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [source, setSource] = useState<ListingSource>("curated_demo");
  const [isFallback, setIsFallback] = useState(true);
  const [providerNotice, setProviderNotice] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const isInitializedRef = useRef(false);

  // Initialize discovery state from URL search parameters on mount & on browser back/forward
  useEffect(() => {
    function applyUrlParams() {
      const params = new URLSearchParams(window.location.search);
      const state = parseDiscoveryStateFromUrl(params);
      setQuery(state.query);
      setCity(state.city);
      setSortKey(state.sortKey);
      setFilters(state.filters);
    }

    applyUrlParams();
    isInitializedRef.current = true;

    window.addEventListener("popstate", applyUrlParams);
    return () => window.removeEventListener("popstate", applyUrlParams);
  }, []);

  // Synchronize complete active discovery state (query, city, sort, all filters) with URL
  useEffect(() => {
    if (!isInitializedRef.current) return;
    const nextSearch = serializeDiscoveryStateToUrl(filters, query, city, sortKey);
    const newUrl = nextSearch ? `${window.location.pathname}${nextSearch}` : window.location.pathname;
    if (window.location.search !== nextSearch) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [query, city, filters, sortKey]);

  // Fetch from server /api/restaurants with debouncing
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timer = setTimeout(async () => {
      setIsLoading(true);
      setApiError(null);

      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (city) params.set("city", city);

        const res = await fetch(`/api/restaurants?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Failed to load places (HTTP ${res.status})`);
        }

        const data = await res.json();
        if (Array.isArray(data.restaurants)) {
          registerDynamicRestaurants(data.restaurants);
        }
        setRestaurants(data.restaurants || []);
        setSource(data.source || "curated_demo");
        setIsFallback(Boolean(data.isFallback));
        setProviderNotice(data.providerNotice || null);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Failed to fetch restaurants:", err);
        setApiError("Could not refresh live restaurants. Showing local records.");
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, city]);

  // Recalculate distances in real time when user GPS location is granted
  const restaurantsWithLiveDistance = useMemo(() => {
    if (!userLocation) return restaurants;

    return restaurants.map((r) => {
      if (r.coordinates && Number.isFinite(r.coordinates.lat) && Number.isFinite(r.coordinates.lng)) {
        return {
          ...r,
          distanceKm: calculateHaversineDistance(userLocation, r.coordinates),
        };
      }
      return r;
    });
  }, [restaurants, userLocation]);

  // Auto-switch sort to nearest when user first grants location
  const handleLocationChange = (coords: { lat: number; lng: number } | null) => {
    setUserLocation(coords);
    if (coords && sortKey === "recommended") {
      setSortKey("nearest");
    }
  };

  const searchError = validateSearchQuery(query);

  const results = useMemo(() => {
    if (searchError) return [];
    const searched = searchRestaurants(restaurantsWithLiveDistance, query);
    const filtered = filterRestaurants(searched, filters);
    return sortRestaurants(filtered, sortKey);
  }, [restaurantsWithLiveDistance, query, filters, sortKey, searchError]);

  const activeFilterCount = countActiveFilters(filters);

  function clearSearchAndFilters() {
    setFilters(emptyFilters);
    setQuery("");
  }

  function handleSelectSuggestion(suggestion: string) {
    setFilters(emptyFilters);
    setQuery(suggestion);
  }

  const currentCityCenter = useMemo(() => {
    const coord = CITY_COORDINATES[city];
    return coord ? { lat: coord.lat, lng: coord.lng } : { lat: 30.7333, lng: 76.7794 };
  }, [city]);

  // Genuine coordinates count for honest map display
  const mappedResults = useMemo(() => {
    return results.filter(
      (r) => r.coordinates && Number.isFinite(r.coordinates.lat) && Number.isFinite(r.coordinates.lng)
    );
  }, [results]);

  const unmappedCount = results.length - mappedResults.length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Discover places worth eating at.
        </h1>
        <p className="mt-2 text-ink-soft">
          Explore real restaurants, genuine directory listings, and interactive map discovery across the Tricity &amp; Delhi.
        </p>
      </div>

      {/* Search & Location Bar */}
      <div className="mt-6 flex flex-col gap-3">
        <div className="max-w-3xl">
          <SearchBar
            value={query}
            onValueChange={setQuery}
            city={city}
            onCityChange={setCity}
          />
        </div>
        <NearbyLocationBar
          userLocation={userLocation}
          onLocationChange={handleLocationChange}
          city={city}
        />
      </div>

      {/* Provenance and status bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#16120E]/80 p-3.5 sm:px-4 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300">
          <DataSourceBadge source={source} />
          <span>
            {source === "google_places"
              ? `Live listings in ${city}`
              : isFallback
              ? `Curated demonstration listings in ${city}`
              : `Directory entries for ${city}`}
          </span>
          {source === "google_places" && (
            <span className="hidden font-medium text-stone-400 sm:inline">
              • Menu prices &amp; cart quotes are demo models
            </span>
          )}
        </div>

        {providerNotice && !providerNotice.includes("GOOGLE_PLACES_API_KEY") && (
          <p className="text-[11px] text-stone-400 italic">
            {providerNotice}
          </p>
        )}
      </div>

      {/* API Key setup notice — shown prominently when key is missing */}
      {providerNotice && providerNotice.includes("GOOGLE_PLACES_API_KEY") && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/50 p-4 text-xs text-amber-200 backdrop-blur-md">
          <p className="font-bold text-amber-300 mb-1">⚙ Live restaurant data requires API setup</p>
          <p className="text-amber-200/80 leading-relaxed">
            <span className="font-mono text-amber-300">GOOGLE_PLACES_API_KEY</span> is not configured.
            To enable live listings from Google Places:
          </p>
          <ol className="mt-2 list-decimal list-inside space-y-1 text-amber-200/70">
            <li>Enable <strong className="text-amber-300">Places API (New)</strong> in <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-amber-100">Google Cloud Console</a></li>
            <li>Create an API key under <em>APIs &amp; Services → Credentials</em></li>
            <li>Add <span className="font-mono text-amber-300">GOOGLE_PLACES_API_KEY=&lt;your-key&gt;</span> to <code>.env.local</code></li>
            <li>Restart the dev server (<span className="font-mono">npm run dev</span>)</li>
          </ol>
          <p className="mt-2 text-amber-200/50">Currently showing curated demonstration data.</p>
        </div>
      )}

      {apiError && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-chili/30 bg-chili/10 p-3 text-xs text-chili backdrop-blur-md">
          <span>{apiError}</span>
          <button
            type="button"
            onClick={() => setCity((c) => c)}
            className="flex items-center gap-1 font-semibold hover:underline"
          >
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      {/* Controls Bar: Results Count + View Switcher + Filter Trigger + Sort */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">{searchError ? 0 : results.length}</span>{" "}
            {results.length === 1 && !searchError ? "place" : "places"} found
            {userLocation ? " near you" : ` in ${city}`}
            {unmappedCount > 0 && viewMode !== "grid" && (
              <span className="text-xs text-ink-soft/80 block sm:inline sm:ml-1">
                ({mappedResults.length} with map coordinates)
              </span>
            )}
          </p>
          {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-chili" />}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Switcher */}
          <div className="flex items-center rounded-xl border border-white/10 bg-[#18130E]/80 p-0.5 text-xs font-semibold backdrop-blur-md">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid View (Cards only)"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all ${
                viewMode === "grid" ? "bg-chili text-white shadow-glow-orange font-bold" : "text-ink-soft hover:text-ink hover:bg-white/5"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              title="Split View (Map &amp; List side-by-side)"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all ${
                viewMode === "split" ? "bg-chili text-white shadow-glow-orange font-bold" : "text-ink-soft hover:text-ink hover:bg-white/5"
              }`}
            >
              <Columns className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Map &amp; List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              title="Map View (Full width map)"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all ${
                viewMode === "map" ? "bg-chili text-white shadow-glow-orange font-bold" : "text-ink-soft hover:text-ink hover:bg-white/5"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Map</span>
            </button>
          </div>

          <FilterDrawerTrigger activeCount={activeFilterCount} onClick={() => setDrawerOpen(true)} />
          <SortDropdown value={sortKey} onChange={setSortKey} />
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="mt-6">
        <FilterChips filters={filters} onChange={setFilters} />

        {viewMode === "map" ? (
          /* Full Map View */
          <div className="mt-4 flex flex-col gap-4">
            <RestaurantMapWrapper
              restaurants={mappedResults}
              activeRestaurantId={activeRestaurantId}
              onSelectRestaurant={setActiveRestaurantId}
              userLocation={userLocation}
              cityCenter={currentCityCenter}
              className="h-[600px] w-full"
            />
            {mappedResults.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#18130E]/60 p-6 text-center">
                <p className="text-sm font-medium text-ink-soft">
                  No restaurants with verified coordinates match the current filters.
                </p>
                <button
                  type="button"
                  onClick={clearSearchAndFilters}
                  className="orange-glow-btn mt-3 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
                >
                  Clear Filters &amp; Search
                </button>
              </div>
            )}
          </div>
        ) : viewMode === "split" ? (
          /* Split View: Filters (Desktop) + 2-col List + Sticky Map */
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr_420px]">
            {/* Left Filter Sidebar */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-xl">
                <FilterPanel filters={filters} onChange={setFilters} />
              </div>
            </aside>

            {/* Middle Restaurant List */}
            <div>
              {searchError ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-16 text-center backdrop-blur-md">
                  <span className="text-3xl">🔍</span>
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">{searchError}</h3>
                  <p className="mt-1 text-xs text-ink-soft">Please enter a valid restaurant, cuisine, or dish name.</p>
                  <button
                    type="button"
                    className="orange-glow-btn mt-4 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
                    onClick={clearSearchAndFilters}
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                <RestaurantGrid
                  restaurants={results}
                  onClearFilters={clearSearchAndFilters}
                  activeRestaurantId={activeRestaurantId}
                  onHoverRestaurant={setActiveRestaurantId}
                  layout="split"
                  searchQuery={query}
                  onSelectSuggestion={handleSelectSuggestion}
                />
              )}
            </div>

            {/* Right Sticky Map */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 flex flex-col gap-2">
                <RestaurantMapWrapper
                  restaurants={mappedResults}
                  activeRestaurantId={activeRestaurantId}
                  onSelectRestaurant={setActiveRestaurantId}
                  userLocation={userLocation}
                  cityCenter={currentCityCenter}
                  className="h-[620px] w-full"
                />
                <p className="px-1 text-[11px] text-ink-soft">
                  Click pins to view highlights • Hover cards to locate
                </p>
              </div>
            </aside>
          </div>
        ) : (
          /* Grid View: Filters (Desktop) + 3-col List */
          <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-xl">
                <FilterPanel filters={filters} onChange={setFilters} />
              </div>
            </aside>

            <div>
              {searchError ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-16 text-center backdrop-blur-md">
                  <span className="text-3xl">🔍</span>
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">{searchError}</h3>
                  <p className="mt-1 text-xs text-ink-soft">Please enter a valid restaurant, cuisine, or dish name.</p>
                  <button
                    type="button"
                    className="orange-glow-btn mt-4 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
                    onClick={clearSearchAndFilters}
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                <RestaurantGrid
                  restaurants={results}
                  onClearFilters={clearSearchAndFilters}
                  activeRestaurantId={activeRestaurantId}
                  onHoverRestaurant={setActiveRestaurantId}
                  layout="grid"
                  searchQuery={query}
                  onSelectSuggestion={handleSelectSuggestion}
                />
              )}
            </div>
          </div>
        )}
      </div>

      <FilterDrawer open={drawerOpen} onOpenChange={setDrawerOpen} activeCount={activeFilterCount}>
        <FilterPanel filters={filters} onChange={setFilters} />
      </FilterDrawer>
    </div>
  );
}
