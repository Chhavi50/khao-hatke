"use client";

import { SearchBar } from "@/components/search-bar";
import { FilterPanel } from "@/components/filter-panel";
import { FilterDrawer } from "@/components/filter-drawer";
import { NearbyLocationBar } from "@/components/nearby-location-bar";
import { RestaurantStatusBar } from "@/components/restaurant-status-bar";
import { RestaurantControlsBar } from "@/components/restaurant-controls-bar";
import { RestaurantDiscoveryViews } from "@/components/restaurant-discovery-views";
import { useRestaurantDiscovery } from "@/components/use-restaurant-discovery";

export default function RestaurantsPage() {
  const {
    restaurants,
    totalCount,
    totalPages,
    page,
    setPage,
    availableAreas,
    city,
    query,
    filters,
    sortKey,
    drawerOpen,
    setDrawerOpen,
    viewMode,
    setViewMode,
    userLocation,
    activeRestaurantId,
    setActiveRestaurantId,
    isLoading,
    apiError,
    source,
    searchError,
    activeFilterCount,
    currentCityCenter,
    mappedResults,
    unmappedCount,
    handleQueryChange,
    handleCityChange,
    handleFiltersChange,
    handleSortChange,
    handleLocationChange,
    clearSearchAndFilters,
    handleSelectSuggestion,
    retryFetch,
  } = useRestaurantDiscovery();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Discover places worth eating at.
        </h1>
        <p className="mt-2 text-ink-soft">
          Search restaurants, cuisines, dishes, and localities across the Tricity &amp; Delhi from our MongoDB directory.
        </p>
      </div>

      {/* Search & Location Bar */}
      <div className="mt-6 flex flex-col gap-3">
        <div className="max-w-3xl">
          <SearchBar
            value={query}
            onValueChange={handleQueryChange}
            city={city}
            onCityChange={handleCityChange}
          />
        </div>
        <NearbyLocationBar
          userLocation={userLocation}
          onLocationChange={handleLocationChange}
          city={city}
        />
      </div>

      {/* Provenance, Clear-All & Error Banner */}
      <RestaurantStatusBar
        source={source}
        city={city}
        hasActiveFiltersOrQuery={activeFilterCount > 0 || Boolean(query.trim())}
        onClearAll={clearSearchAndFilters}
        apiError={apiError}
        onRetry={retryFetch}
      />

      {/* Results Count, View Mode Switcher, Filter Trigger & Sort */}
      <RestaurantControlsBar
        totalCount={totalCount}
        mappedCount={mappedResults.length}
        unmappedCount={unmappedCount}
        city={city}
        hasUserLocation={Boolean(userLocation)}
        isLoading={isLoading}
        hasSearchError={Boolean(searchError)}
        isSearching={Boolean(query.trim())}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        activeFilterCount={activeFilterCount}
        onOpenFilterDrawer={() => setDrawerOpen(true)}
        sortKey={sortKey}
        onSortChange={handleSortChange}
      />

      {/* Filter Chips, Sidebar Filters, Results Grid/Cards & Map */}
      <RestaurantDiscoveryViews
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        restaurants={restaurants}
        mappedResults={mappedResults}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        availableAreas={availableAreas}
        userLocation={userLocation}
        currentCityCenter={currentCityCenter}
        activeRestaurantId={activeRestaurantId}
        onSelectRestaurant={setActiveRestaurantId}
        query={query}
        searchError={searchError}
        isLoading={isLoading}
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={setPage}
        onClearAll={clearSearchAndFilters}
        onSelectSuggestion={handleSelectSuggestion}
      />

      {/* Mobile Filter Drawer */}
      <FilterDrawer open={drawerOpen} onOpenChange={setDrawerOpen} activeCount={activeFilterCount}>
        <FilterPanel
          filters={filters}
          onChange={handleFiltersChange}
          hasUserLocation={Boolean(userLocation)}
          availableAreas={availableAreas}
        />
      </FilterDrawer>
    </div>
  );
}
