"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Heart,
  Scale,
  Search,
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";
import { RestaurantCard } from "@/components/restaurant-card";
import { RestaurantGrid } from "@/components/restaurant-grid";
import {
  fetchRestaurantsByIds,
  getRestaurantById,
  getRestaurants,
  getRestaurantsByIds,
} from "@/lib/data";
import { MAX_COMPARE, type Restaurant } from "@/types";
import { cn, formatINR, getListedSavings } from "@/lib/utils";

type FavoriteSort = "recent" | "rating" | "price_asc" | "distance" | "savings";
type QuickFilter = "all" | "open_now" | "with_offers" | "veg";

export default function FavoritesPage() {
  const router = useRouter();
  const { favoriteIds, isLoading, error, refreshFavorites } = useFavorites();
  const { selectedIds, addToCompare } = useCompare();

  const [resolvedDynamic, setResolvedDynamic] = useState<Restaurant[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<FavoriteSort>("recent");

  // Asynchronously resolve any dynamic/Google Places restaurants in favorites
  useEffect(() => {
    let active = true;
    const missing = favoriteIds.filter((id) => !getRestaurantById(id));
    if (missing.length > 0) {
      fetchRestaurantsByIds(missing).then((fetched) => {
        if (active && fetched.length > 0) {
          setResolvedDynamic((prev) => {
            const map = new Map(prev.map((r) => [r.id, r]));
            for (const r of fetched) map.set(r.id, r);
            return Array.from(map.values());
          });
        }
      });
    }
    return () => {
      active = false;
    };
  }, [favoriteIds]);

  const favoriteRestaurants = useMemo(() => {
    const staticResolved = getRestaurantsByIds(favoriteIds);
    const dynamicMap = new Map(resolvedDynamic.map((r) => [r.id, r]));
    const seen = new Set<string>();
    const results: Restaurant[] = [];

    for (const id of favoriteIds) {
      const match = staticResolved.find((r) => r.id === id) ?? dynamicMap.get(id);
      if (match && !seen.has(match.id)) {
        seen.add(match.id);
        results.push(match);
      }
    }
    return results;
  }, [favoriteIds, resolvedDynamic]);

  const stats = useMemo(() => {
    if (favoriteRestaurants.length === 0) {
      return { openCount: 0, offerCount: 0, avgRating: "0.0", maxSavings: 0 };
    }
    const openCount = favoriteRestaurants.filter((r) => r.openNow).length;
    const offerCount = favoriteRestaurants.filter(
      (r) => Boolean(r.offer) || getListedSavings(r.listedPrice, r.bestPrice) > 0
    ).length;
    const avg =
      favoriteRestaurants.reduce((acc, r) => acc + r.rating, 0) /
      favoriteRestaurants.length;
    const maxSavings = Math.max(
      0,
      ...favoriteRestaurants.map((r) => getListedSavings(r.listedPrice, r.bestPrice))
    );
    return {
      openCount,
      offerCount,
      avgRating: avg.toFixed(1),
      maxSavings,
    };
  }, [favoriteRestaurants]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const r of favoriteRestaurants) {
      if (r.category) set.add(r.category);
    }
    return Array.from(set);
  }, [favoriteRestaurants]);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = favoriteRestaurants.filter((r) => {
      if (quickFilter === "open_now" && !r.openNow) return false;
      if (
        quickFilter === "with_offers" &&
        !r.offer &&
        getListedSavings(r.listedPrice, r.bestPrice) === 0
      ) {
        return false;
      }
      if (quickFilter === "veg" && !r.isVeg && !r.dietary?.isVeg) return false;
      if (selectedCategory !== "all" && r.category !== selectedCategory) return false;

      if (q) {
        const haystack = [
          r.name,
          r.city,
          r.category,
          r.offer ?? "",
          ...r.cuisines,
          ...r.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "recent") {
      // Most recently saved appears first
      list = [...list].reverse();
    } else if (sortBy === "rating") {
      list = [...list].sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "price_asc") {
      list = [...list].sort(
        (a, b) => (a.priceForTwo ?? Infinity) - (b.priceForTwo ?? Infinity)
      );
    } else if (sortBy === "distance") {
      list = [...list].sort(
        (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
      );
    } else if (sortBy === "savings") {
      list = [...list].sort(
        (a, b) =>
          getListedSavings(b.listedPrice, b.bestPrice) -
          getListedSavings(a.listedPrice, a.bestPrice)
      );
    }

    return list;
  }, [favoriteRestaurants, searchQuery, quickFilter, selectedCategory, sortBy]);

  const starterPicks = useMemo(() => getRestaurants().slice(0, 3), []);
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    quickFilter !== "all" ||
    selectedCategory !== "all";

  const stagedFromFavorites = useMemo(
    () => selectedIds.filter((id) => favoriteIds.includes(id)).length,
    [selectedIds, favoriteIds]
  );

  function clearFilters() {
    setSearchQuery("");
    setQuickFilter("all");
    setSelectedCategory("all");
  }

  function handleCompareSaved() {
    const source = filteredRestaurants.length >= 2 ? filteredRestaurants : favoriteRestaurants;
    for (const r of source.slice(0, MAX_COMPARE)) {
      addToCompare(r.id);
    }
    router.push("/compare");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-chili/30 bg-chili/10 px-3 py-1 text-xs font-semibold text-chili">
            <Heart className="h-3.5 w-3.5 fill-chili" />
            <span>Your Saved Shortlist</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Favorites
          </h1>
          <p className="mt-2 text-ink-soft">
            Track your go-to spots, filter by what&apos;s open or on offer, and send them straight to comparison.
          </p>
        </div>

        {favoriteRestaurants.length >= 2 && (
          <button
            type="button"
            onClick={handleCompareSaved}
            className="orange-glow-btn inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-glow-orange transition-transform hover:scale-[1.02] active:scale-95"
          >
            <Scale className="h-4 w-4" />
            <span>
              Compare {hasActiveFilters && filteredRestaurants.length >= 2 ? "Filtered" : "Saved"} Places (
              {Math.min(
                (hasActiveFilters && filteredRestaurants.length >= 2
                  ? filteredRestaurants
                  : favoriteRestaurants
                ).length,
                MAX_COMPARE
              )}
              )
            </span>
          </button>
        )}
      </div>

      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-chili/30 bg-chili/10 px-6 py-4 text-xs text-chili">
          <p className="text-sm font-medium text-chili">{error}</p>
          <button
            type="button"
            className="rounded-full border border-chili/40 bg-chili/20 px-3 py-1 font-semibold text-white hover:bg-chili/30"
            onClick={() => void refreshFavorites()}
          >
            Try again
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-3xl border border-white/10 bg-[#16120E]/75"
            />
          ))}
        </div>
      ) : favoriteRestaurants.length === 0 ? (
        <div className="mt-8 space-y-8">
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-14 text-center backdrop-blur-md">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-chili/30 bg-chili/10 text-chili shadow-glow-sm">
              <Heart className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-ink">No favorites saved yet</h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-soft">
              Tap the heart icon on any restaurant to build your shortlist, or start by saving one of these popular spots below.
            </p>
            <Link
              href="/restaurants"
              className="orange-glow-btn mt-6 inline-flex h-10 items-center justify-center rounded-full px-6 text-xs font-bold text-white shadow-glow-orange"
            >
              Discover All Places
            </Link>
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <Sparkles className="h-4 w-4 text-turmeric" />
                <span>Popular Picks to Get Started</span>
              </h3>
              <Link href="/restaurants" className="text-xs font-semibold text-chili hover:underline">
                Browse more →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {starterPicks.map((r) => (
                <RestaurantCard key={r.id} restaurant={r} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Summary Stats Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                Saved Places
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-ink">
                {favoriteRestaurants.length}
              </p>
            </div>
            <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                <Clock className="h-3.5 w-3.5 text-curry" />
                <span>Open Now</span>
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-curry">
                {stats.openCount}
                <span className="ml-1 text-xs font-medium text-ink-soft">
                  / {favoriteRestaurants.length}
                </span>
              </p>
            </div>
            <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                <Tag className="h-3.5 w-3.5 text-chili" />
                <span>Active Offers</span>
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-ink">
                {stats.offerCount}
                {stats.maxSavings > 0 && (
                  <span className="ml-1.5 text-xs font-medium text-curry">
                    (up to {formatINR(stats.maxSavings)} off)
                  </span>
                )}
              </p>
            </div>
            <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                <Star className="h-3.5 w-3.5 text-turmeric" />
                <span>Avg Rating</span>
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-turmeric">
                {stats.avgRating} ★
              </p>
            </div>
          </div>

          {/* Search, Filter & Sort Toolbar */}
          <div className="rounded-3xl border border-white/10 bg-[#16120E]/80 p-4 backdrop-blur-md">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved places by name, cuisine, city, or deal…"
                  aria-label="Search saved favorites"
                  className="h-10 w-full rounded-full border border-white/10 bg-black/40 pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted focus:border-chili/60 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="favorites-sort" className="text-xs font-semibold text-ink-soft">
                  Sort:
                </label>
                <select
                  id="favorites-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as FavoriteSort)}
                  className="h-10 rounded-full border border-white/10 bg-black/50 px-3.5 text-xs font-semibold text-ink focus:border-chili/60 focus:outline-none"
                >
                  <option value="recent">Recently Saved</option>
                  <option value="rating">Highest Rated</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="distance">Nearest First</option>
                  <option value="savings">Biggest Savings</option>
                </select>

                {stagedFromFavorites > 0 && (
                  <Link
                    href="/compare"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-curry/40 bg-curry/15 px-3.5 text-xs font-semibold text-curry hover:bg-curry/25"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    <span>{stagedFromFavorites} in Compare →</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Filter Chips */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: "All Saved" },
                  { id: "open_now", label: "Open Now" },
                  { id: "with_offers", label: "With Offers" },
                  { id: "veg", label: "Pure Veg" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setQuickFilter(chip.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    quickFilter === chip.id
                      ? "border-chili bg-chili/20 text-chili"
                      : "border-white/10 bg-white/5 text-ink-soft hover:border-white/25 hover:text-ink"
                  )}
                >
                  {chip.label}
                </button>
              ))}

              {categories.length > 1 && (
                <>
                  <span className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setSelectedCategory((prev) => (prev === cat ? "all" : cat))
                      }
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        selectedCategory === cat
                          ? "border-turmeric bg-turmeric/20 text-turmeric"
                          : "border-white/10 bg-white/5 text-ink-soft hover:border-white/25 hover:text-ink"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ml-auto text-xs font-semibold text-chili hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-ink-soft">
            <p>
              Showing <span className="font-semibold text-ink">{filteredRestaurants.length}</span> of{" "}
              <span className="font-semibold text-ink">{favoriteRestaurants.length}</span> saved{" "}
              {favoriteRestaurants.length === 1 ? "place" : "places"}
            </p>
          </div>

          <RestaurantGrid
            restaurants={filteredRestaurants}
            searchQuery={searchQuery.trim() || undefined}
            onClearFilters={hasActiveFilters ? clearFilters : undefined}
          />
        </div>
      )}
    </div>
  );
}
