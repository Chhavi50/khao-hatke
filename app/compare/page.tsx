"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Heart,
  MapPin,
  Plus,
  Scale,
  Search,
  Share2,
  Star,
  Tag,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useCompare } from "@/components/compare-provider";
import { useFavorites } from "@/components/favorites-provider";
import {
  fetchRestaurantsByIds,
  getRestaurantById,
  getRestaurants,
  getRestaurantsForComparison,
} from "@/lib/data";
import { getBestMatch } from "@/services/compare";
import { ComparisonTable } from "@/components/comparison-table";
import { BestMatchCard } from "@/components/best-match-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { MAX_COMPARE, type Restaurant } from "@/types";
import { formatINR, getListedSavings } from "@/lib/utils";

export default function ComparePage() {
  const { selectedIds, addToCompare, removeFromCompare, clearCompare } = useCompare();
  const { favoriteIds } = useFavorites();
  const [resolvedDynamic, setResolvedDynamic] = useState<Restaurant[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  // Automatically stage restaurants requested via URL e.g. /compare?add=r3 or /compare?ids=r1,r2
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idsParam = params.get("ids");
    const singleAdd = params.get("add") || params.get("id");

    const requested = idsParam
      ? idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : singleAdd
      ? [singleAdd.trim()]
      : [];

    if (requested.length > 0) {
      for (const id of requested.slice(0, MAX_COMPARE)) {
        if (!selectedIds.includes(id)) {
          addToCompare(id);
        }
      }
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [selectedIds, addToCompare]);

  // Asynchronously resolve any dynamic/Google Places restaurants in comparison list
  useEffect(() => {
    let active = true;
    const missing = selectedIds.filter((id) => !getRestaurantById(id));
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
  }, [selectedIds]);

  const restaurants = useMemo(() => {
    const staticResolved = getRestaurantsForComparison(selectedIds);
    const dynamicMap = new Map(resolvedDynamic.map((r) => [r.id, r]));
    return selectedIds
      .map((id) => staticResolved.find((r) => r.id === id) ?? dynamicMap.get(id))
      .filter((r): r is Restaurant => r !== undefined);
  }, [selectedIds, resolvedDynamic]);

  const bestMatch = useMemo(() => getBestMatch(restaurants), [restaurants]);
  const suggestions = useMemo(() => getRestaurants().slice(0, 3), []);

  // Candidates available in the inline quick-add picker (favorites sorted first)
  const pickerCandidates = useMemo(() => {
    const all = getRestaurants();
    const favSet = new Set(favoriteIds);
    const q = pickerQuery.trim().toLowerCase();

    return all
      .filter((r) => !selectedIds.includes(r.id))
      .filter((r) => {
        if (!q) return true;
        return [r.name, r.city, r.category, ...r.cuisines]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => Number(favSet.has(b.id)) - Number(favSet.has(a.id)))
      .slice(0, 6);
  }, [favoriteIds, selectedIds, pickerQuery]);

  const quickComparables = useMemo(() => {
    if (restaurants.length !== 1) return [];
    const current = restaurants[0];
    return getRestaurants()
      .filter(
        (r) =>
          r.id !== current.id &&
          (r.category === current.category ||
            r.cuisines.some((c) => current.cuisines.includes(c)))
      )
      .slice(0, 2);
  }, [restaurants]);

  const winnerHighlights = useMemo(() => {
    if (restaurants.length < 2) return null;

    const highestRated = [...restaurants].sort((a, b) => b.rating - a.rating)[0];
    const affordableList = restaurants.filter(
      (r) => typeof r.priceForTwo === "number" && r.priceForTwo > 0
    );
    const mostAffordable =
      affordableList.length > 0
        ? [...affordableList].sort(
            (a, b) => (a.priceForTwo ?? Infinity) - (b.priceForTwo ?? Infinity)
          )[0]
        : null;

    const distanceList = restaurants.filter(
      (r) => typeof r.distanceKm === "number" && Number.isFinite(r.distanceKm)
    );
    const closest =
      distanceList.length > 0
        ? [...distanceList].sort(
            (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
          )[0]
        : null;

    const biggestSavings = [...restaurants].sort(
      (a, b) =>
        getListedSavings(b.listedPrice, b.bestPrice) -
        getListedSavings(a.listedPrice, a.bestPrice)
    )[0];
    const topSavingsAmount = biggestSavings
      ? getListedSavings(biggestSavings.listedPrice, biggestSavings.bestPrice)
      : 0;

    return {
      highestRated,
      mostAffordable,
      closest,
      biggestSavings: topSavingsAmount > 0 ? biggestSavings : null,
      topSavingsAmount,
    };
  }, [restaurants]);

  async function handleCopyShareLink() {
    if (selectedIds.length === 0) return;
    const shareUrl = `${window.location.origin}/compare?ids=${encodeURIComponent(
      selectedIds.join(",")
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  function handleCompareFavorites() {
    for (const id of favoriteIds.slice(0, MAX_COMPARE)) {
      addToCompare(id);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-chili/30 bg-chili/10 px-3 py-1 text-xs font-semibold text-chili">
            <Scale className="h-3.5 w-3.5" />
            <span>Side-by-Side Decision Matrix</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {restaurants.length === 0 ? "Compare before you decide." : "Side-by-side comparison"}
          </h1>
          <p className="mt-2 text-ink-soft">
            {restaurants.length === 0
              ? "Add up to 3 restaurants to compare prices, ratings, deals, and amenities side-by-side."
              : restaurants.length === 1
              ? "1 place staged. Add at least one more restaurant to unlock comparative picks and savings."
              : `Comparing ${restaurants.length} of ${MAX_COMPARE} slots.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {restaurants.length < MAX_COMPARE && (
            <button
              type="button"
              onClick={() => setPickerOpen((prev) => !prev)}
              className="orange-glow-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-glow-orange transition-transform hover:scale-[1.02] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{pickerOpen ? "Close Picker" : "Add Place"}</span>
            </button>
          )}

          {restaurants.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-white/30 hover:bg-white/10"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-curry" />
                    <span className="text-curry">Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3.5 py-2 text-xs font-semibold text-ink-soft transition-colors hover:border-chili/40 hover:text-chili"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Inline Quick-Add Restaurant Picker */}
      {pickerOpen && restaurants.length < MAX_COMPARE && (
        <div className="mt-6 rounded-3xl border border-chili/30 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Add a restaurant to compare ({restaurants.length}/{MAX_COMPARE} filled)
              </h2>
              <p className="text-xs text-ink-soft">
                Your saved favorites are listed first for one-tap comparison.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              aria-label="Close restaurant picker"
              className="rounded-full p-1.5 text-ink-soft hover:bg-white/10 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input
              type="text"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search by restaurant name, cuisine, or city…"
              aria-label="Search restaurants to add to comparison"
              className="h-10 w-full rounded-full border border-white/10 bg-black/40 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-chili/60 focus:outline-none"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pickerCandidates.length === 0 ? (
              <p className="col-span-full py-3 text-center text-xs text-ink-soft">
                No matching restaurants found. Try a different search or browse all places.
              </p>
            ) : (
              pickerCandidates.map((candidate) => {
                const isSaved = favoriteIds.includes(candidate.id);
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => addToCompare(candidate.id)}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-left transition-all hover:border-chili/50 hover:bg-white/5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-ink">{candidate.name}</p>
                        {isSaved && (
                          <Heart className="h-3 w-3 shrink-0 fill-chili text-chili" />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-ink-soft">
                        {candidate.city} · ⭐ {candidate.rating.toFixed(1)}
                        {candidate.priceForTwo ? ` · ${formatINR(candidate.priceForTwo)} for two` : ""}
                      </p>
                    </div>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-chili/20 text-chili">
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {restaurants.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-16 text-center backdrop-blur-md">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-chili shadow-glow-orange">
            <Scale className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink">
            Nothing staged for comparison yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-soft">
            Use &ldquo;Add Place&rdquo; above, pull directly from your favorites, or tap &ldquo;Compare&rdquo; on any starter restaurant below.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {favoriteIds.length >= 2 && (
              <button
                type="button"
                onClick={handleCompareFavorites}
                className="orange-glow-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-glow-orange"
              >
                <Heart className="h-3.5 w-3.5 fill-white" />
                <span>Compare Saved Favorites ({Math.min(favoriteIds.length, MAX_COMPARE)})</span>
              </button>
            )}
            <Link
              href="/restaurants"
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold text-ink hover:bg-white/10"
            >
              Browse All Restaurants
            </Link>
          </div>

          <div className="mt-8 grid w-full max-w-4xl grid-cols-1 gap-5 text-left sm:grid-cols-3">
            {suggestions.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {bestMatch && restaurants.length > 1 && <BestMatchCard match={bestMatch} />}

          {/* Quick-Stat Winner Strip */}
          {winnerHighlights && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                  <Star className="h-3.5 w-3.5 text-turmeric" />
                  <span>Highest Rated</span>
                </p>
                <p className="mt-1 truncate font-display text-base font-bold text-ink">
                  {winnerHighlights.highestRated.name}
                </p>
                <p className="text-xs font-semibold text-turmeric">
                  {winnerHighlights.highestRated.rating.toFixed(1)} ★ (
                  {winnerHighlights.highestRated.reviewCount.toLocaleString("en-IN")} reviews)
                </p>
              </div>

              {winnerHighlights.mostAffordable && (
                <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                    <Wallet className="h-3.5 w-3.5 text-curry" />
                    <span>Most Affordable</span>
                  </p>
                  <p className="mt-1 truncate font-display text-base font-bold text-ink">
                    {winnerHighlights.mostAffordable.name}
                  </p>
                  <p className="text-xs font-semibold text-curry">
                    {formatINR(winnerHighlights.mostAffordable.priceForTwo!)} for two
                  </p>
                </div>
              )}

              {winnerHighlights.closest && (
                <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                    <MapPin className="h-3.5 w-3.5 text-chili" />
                    <span>Closest to You</span>
                  </p>
                  <p className="mt-1 truncate font-display text-base font-bold text-ink">
                    {winnerHighlights.closest.name}
                  </p>
                  <p className="text-xs font-semibold text-chili">
                    {winnerHighlights.closest.distanceKm!.toFixed(1)} km away
                  </p>
                </div>
              )}

              {winnerHighlights.biggestSavings && (
                <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                    <Tag className="h-3.5 w-3.5 text-curry" />
                    <span>Biggest Deal Gap</span>
                  </p>
                  <p className="mt-1 truncate font-display text-base font-bold text-ink">
                    {winnerHighlights.biggestSavings.name}
                  </p>
                  <p className="text-xs font-semibold text-curry">
                    Save {formatINR(winnerHighlights.topSavingsAmount)} on featured dish
                  </p>
                </div>
              )}
            </div>
          )}

          <ComparisonTable
            restaurants={restaurants}
            bestMatchId={restaurants.length > 1 ? bestMatch?.restaurant.id : undefined}
            onRemove={removeFromCompare}
          />

          {restaurants.length === 1 && quickComparables.length > 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#16120E]/80 p-5 backdrop-blur-md">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  💡 Compare {restaurants[0]?.name} with a similar {restaurants[0]?.category}:
                </h3>
                <Link href="/restaurants" className="text-xs font-semibold text-chili hover:underline">
                  Browse all places →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {quickComparables.map((r) => (
                  <RestaurantCard key={r.id} restaurant={r} />
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/restaurants" className="text-sm font-semibold text-chili hover:underline">
              {restaurants.length < MAX_COMPARE ? "Browse more restaurants →" : "Manage your restaurants →"}
            </Link>
            <button
              type="button"
              onClick={clearCompare}
              className="text-sm font-semibold text-ink-soft hover:text-ink"
            >
              Clear comparison
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
