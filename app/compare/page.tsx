"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Scale } from "lucide-react";
import { useCompare } from "@/components/compare-provider";
import { getRestaurantsForComparison, getRestaurants, fetchRestaurantsByIds, getRestaurantById } from "@/lib/data";
import { getBestMatch } from "@/services/compare";
import { ComparisonTable } from "@/components/comparison-table";
import { BestMatchCard } from "@/components/best-match-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";
import { MAX_COMPARE, type Restaurant } from "@/types";

export default function ComparePage() {
  const { selectedIds, addToCompare, removeFromCompare, clearCompare } = useCompare();
  const [resolvedDynamic, setResolvedDynamic] = useState<Restaurant[]>([]);

  // Automatically stage any restaurant requested via URL e.g. /compare?add=r3
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toAdd = params.get("add") || params.get("id");
    if (toAdd && !selectedIds.includes(toAdd)) {
      addToCompare(toAdd);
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

  const quickComparables = useMemo(() => {
    if (restaurants.length !== 1) return [];
    const current = restaurants[0];
    return getRestaurants()
      .filter(
        (r) =>
          r.id !== current.id &&
          (r.category === current.category || r.cuisines.some((c) => current.cuisines.includes(c)))
      )
      .slice(0, 2);
  }, [restaurants]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {restaurants.length === 0 ? "Compare before you decide." : "Side-by-side comparison"}
        </h1>
        <p className="mt-2 text-ink-soft">
          {restaurants.length === 0
            ? "Add restaurants to see prices, ratings, deals and details side-by-side."
            : restaurants.length === 1
            ? "1 place staged. Add at least one more restaurant to unlock comparative savings."
            : `Comparing ${restaurants.length} of a maximum ${MAX_COMPARE} places.`}
        </p>
      </div>

      {restaurants.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-chili shadow-glow-orange">
            <Scale className="h-6 w-6" />
          </span>
          <p className="mt-4 max-w-sm text-sm text-ink-soft">
            Tap &ldquo;Compare&rdquo; on any restaurant card to stage it here side-by-side — try one of these to start:
          </p>
          <div className="mt-6 grid w-full max-w-3xl grid-cols-1 gap-5 text-left sm:grid-cols-3">
            {suggestions.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
          <Link href="/restaurants" className="orange-glow-btn mt-6 inline-flex items-center justify-center rounded-full px-6 py-3 text-xs font-bold text-white shadow-glow-orange">
            Browse Restaurants
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {bestMatch && restaurants.length > 1 && <BestMatchCard match={bestMatch} />}

          <ComparisonTable restaurants={restaurants} onRemove={removeFromCompare} />

          {restaurants.length === 1 && quickComparables.length > 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#16120E]/80 p-5 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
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
              {restaurants.length < MAX_COMPARE ? "Add another restaurant →" : "Manage your restaurants →"}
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
