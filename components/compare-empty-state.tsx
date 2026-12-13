"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { RestaurantCard } from "@/components/restaurant-card";
import type { Restaurant } from "@/types";

export function CompareEmptyState({ suggestions }: { suggestions: Restaurant[] }) {
  return (
    <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-chili shadow-glow-orange">
        <Scale className="h-6 w-6" />
      </span>
      <p className="mt-4 max-w-sm text-sm text-ink-soft">
        Tap &ldquo;Compare&rdquo; on any restaurant card or use the selector above — try one of these to start:
      </p>
      {suggestions.length > 0 && (
        <div className="mt-6 grid w-full max-w-3xl grid-cols-1 gap-5 text-left sm:grid-cols-3">
          {suggestions.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      )}
      <Link
        href="/restaurants"
        className="orange-glow-btn mt-6 inline-flex items-center justify-center rounded-full px-6 py-3 text-xs font-bold text-white shadow-glow-orange"
      >
        Browse Restaurants
      </Link>
    </div>
  );
}

export function CompareSimilarSuggestions({
  currentRestaurant,
  quickComparables,
}: {
  currentRestaurant: Restaurant;
  quickComparables: Restaurant[];
}) {
  if (quickComparables.length === 0) return null;

  return (
    <div className="rounded-3xl border border-white/10 bg-[#16120E]/80 p-5 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-sm font-bold text-ink">
          💡 Compare {currentRestaurant.name} with a similar {currentRestaurant.category}:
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
  );
}
