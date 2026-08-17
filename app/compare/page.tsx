"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Scale } from "lucide-react";
import { useCompare } from "@/components/compare-provider";
import { getRestaurantsForComparison, getRestaurants } from "@/lib/data";
import { getBestMatch } from "@/services/compare";
import { ComparisonTable } from "@/components/comparison-table";
import { BestMatchCard } from "@/components/best-match-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";
import { MAX_COMPARE } from "@/types";

export default function ComparePage() {
  const { selectedIds, removeFromCompare, clearCompare } = useCompare();
  const restaurants = useMemo(() => getRestaurantsForComparison(selectedIds), [selectedIds]);
  const bestMatch = useMemo(() => getBestMatch(restaurants), [restaurants]);
  const suggestions = useMemo(() => getRestaurants().slice(0, 3), []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {restaurants.length === 0 ? "Compare before you decide." : "Side-by-side comparison"}
        </h1>
        <p className="mt-2 text-ink-soft">
          {restaurants.length === 0
            ? "Add restaurants to see prices, ratings, deals and details side-by-side."
            : `Comparing ${restaurants.length} of a maximum ${MAX_COMPARE} places.`}
        </p>
      </div>

      {restaurants.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/50 px-6 py-20 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-paper-dim">
            <Scale className="h-6 w-6 text-ink-soft" />
          </span>
          <p className="mt-4 max-w-sm text-sm text-ink-soft">
            Tap &ldquo;Compare&rdquo; on any restaurant card to add it here — try one of these to start:
          </p>
          <div className="mt-6 grid w-full max-w-3xl grid-cols-1 gap-5 text-left sm:grid-cols-3">
            {suggestions.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
          <Link href="/restaurants" className="mt-6">
            <Button variant="primary">Browse restaurants</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {bestMatch && restaurants.length > 1 && <BestMatchCard match={bestMatch} />}

          <ComparisonTable restaurants={restaurants} onRemove={removeFromCompare} />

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
