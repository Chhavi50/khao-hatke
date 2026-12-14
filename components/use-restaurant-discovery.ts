"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { registerDynamicRestaurants } from "@/lib/data";
import { CITY_COORDINATES } from "@/data/cities";
import {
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

const PAGE_LIMIT = 12;

export type DiscoveryViewMode = "grid" | "split" | "map";

export function useRestaurantDiscovery() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [availableAreas, setAvailableAreas] = useState<string[]>([]);

  const [city, setCity] = useState("All Cities");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<RestaurantFilters>(emptyFilters);
  const [sortKey, setSortKey] = useState<SortKey>("recommended");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [viewMode, setViewMode] = useState<DiscoveryViewMode>("split");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [activeRestaurantId, setActiveRestaurantId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [source, setSource] = useState<ListingSource>("verified_manual");
  const [reloadToken, setReloadToken] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const isInitializedRef = useRef(false);
  const prevQueryRef = useRef(query);

  useEffect(() => {
    function applyUrlParams() {
      const params = new URLSearchParams(window.location.search);
      const state = parseDiscoveryStateFromUrl(params);
      const rawCity = params.get("city");
      const urlPage = parseInt(params.get("page") || "1", 10);

      setQuery(state.query);
      setCity(rawCity ? state.city : "All Cities");
      setSortKey(state.sortKey);
      setFilters(state.filters);
      setPage(Number.isFinite(urlPage) && urlPage > 0 ? urlPage : 1);
    }

    applyUrlParams();
    isInitializedRef.current = true;

    window.addEventListener("popstate", applyUrlParams);
    return () => window.removeEventListener("popstate", applyUrlParams);
  }, []);

  useEffect(() => {
    if (!isInitializedRef.current) return;
    const effectiveCity = city === "All Cities" ? "all" : city;
    const baseSearch = serializeDiscoveryStateToUrl(filters, query, effectiveCity, sortKey);
    const params = new URLSearchParams(baseSearch.startsWith("?") ? baseSearch.slice(1) : baseSearch);
    if (effectiveCity === "all") params.delete("city");
    if (page > 1) params.set("page", String(page));

    const nextStr = params.toString();
    const nextSearch = nextStr ? `?${nextStr}` : "";
    const newUrl = nextSearch ? `${window.location.pathname}${nextSearch}` : window.location.pathname;
    if (window.location.search !== nextSearch) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [query, city, filters, sortKey, page]);

  const searchError = validateSearchQuery(query);

  useEffect(() => {
    if (!isInitializedRef.current) return;
    if (searchError) {
      setRestaurants([]);
      setTotalCount(0);
      setTotalPages(0);
      setIsLoading(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const isSearchTyping = prevQueryRef.current !== query;
    prevQueryRef.current = query;
    const delayMs = isSearchTyping ? 220 : 0;

    const timer = setTimeout(async () => {
      setIsLoading(true);
      setApiError(null);

      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (city && city !== "All Cities") params.set("city", city);
        if (filters.area?.trim()) params.set("area", filters.area.trim());
        if (filters.categories.length > 0) params.set("category", filters.categories.join(","));
        if (filters.cuisines.length > 0) params.set("cuisine", filters.cuisines.join(","));
        if (filters.priceBuckets.length > 0) params.set("price", filters.priceBuckets.join(","));
        if (filters.minRating !== null) params.set("rating", String(filters.minRating));
        if (userLocation && filters.maxDistanceKm !== null) {
          params.set("distance", String(filters.maxDistanceKm));
        }
        if (filters.serviceModes?.length > 0) {
          params.set("mode", filters.serviceModes.join(","));
        }
        if (filters.openNow) params.set("open", "true");
        if (filters.offersOnly) params.set("deals", "true");
        if (filters.vegOnly) params.set("veg", "true");
        if (filters.features.length > 0) params.set("feature", filters.features.join(","));
        if (filters.tags && filters.tags.length > 0) params.set("tag", filters.tags.join(","));
        if (sortKey) params.set("sort", sortKey);
        if (userLocation) {
          params.set("lat", String(userLocation.lat));
          params.set("lng", String(userLocation.lng));
        }
        params.set("page", String(page));
        params.set("limit", String(PAGE_LIMIT));

        const res = await fetch(`/api/restaurants?${params.toString()}`, {
          signal: controller.signal,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `Failed to load restaurants (HTTP ${res.status})`);
        }

        const list: Restaurant[] = Array.isArray(data.restaurants) ? data.restaurants : [];
        if (list.length > 0) {
          registerDynamicRestaurants(list);
        }
        setRestaurants(list);
        setTotalCount(typeof data.total === "number" ? data.total : list.length);
        setTotalPages(typeof data.totalPages === "number" ? data.totalPages : 1);
        if (Array.isArray(data.facets?.areas)) {
          setAvailableAreas(data.facets.areas);
        }
        setSource(data.source || "verified_manual");
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Failed to fetch restaurants:", err);
        setApiError(
          err instanceof Error
            ? err.message
            : "Could not load restaurants from MongoDB. Please try again."
        );
        setRestaurants([]);
        setTotalCount(0);
        setTotalPages(0);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, city, filters, sortKey, userLocation, page, searchError, reloadToken]);

  const handleQueryChange = useCallback((nextQuery: string) => {
    setQuery(nextQuery);
    setPage(1);
  }, []);

  const handleCityChange = useCallback((nextCity: string) => {
    setCity(nextCity);
    setFilters((prev) => ({ ...prev, area: "" }));
    setPage(1);
  }, []);

  const handleFiltersChange = useCallback((nextFilters: RestaurantFilters) => {
    setFilters(nextFilters);
    setPage(1);
  }, []);

  const handleSortChange = useCallback((nextSort: SortKey) => {
    setSortKey(nextSort);
    setPage(1);
  }, []);

  const handleLocationChange = useCallback(
    (coords: { lat: number; lng: number } | null) => {
      setUserLocation(coords);
      setPage(1);
      if (coords && sortKey === "recommended") {
        setSortKey("nearest");
      } else if (!coords) {
        if (sortKey === "nearest") setSortKey("recommended");
        setFilters((prev) =>
          prev.maxDistanceKm !== null ? { ...prev, maxDistanceKm: null } : prev
        );
      }
    },
    [sortKey]
  );

  const clearSearchAndFilters = useCallback(() => {
    setFilters(emptyFilters);
    setQuery("");
    setPage(1);
  }, []);

  const handleSelectSuggestion = useCallback((suggestion: string) => {
    setFilters(emptyFilters);
    setQuery(suggestion);
    setPage(1);
  }, []);

  const retryFetch = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  const activeFilterCount = countActiveFilters(filters);

  const currentCityCenter = useMemo(() => {
    const coord = CITY_COORDINATES[city];
    return coord ? { lat: coord.lat, lng: coord.lng } : { lat: 30.7333, lng: 76.7794 };
  }, [city]);

  const mappedResults = useMemo(() => {
    return restaurants.filter(
      (r) => r.coordinates && Number.isFinite(r.coordinates.lat) && Number.isFinite(r.coordinates.lng)
    );
  }, [restaurants]);

  const unmappedCount = restaurants.length - mappedResults.length;

  return {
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
  };
}
