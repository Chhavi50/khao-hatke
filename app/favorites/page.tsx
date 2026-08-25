"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useFavorites } from "@/components/favorites-provider";
import { RestaurantGrid } from "@/components/restaurant-grid";
import { getRestaurantsByIds } from "@/lib/data";
import { Button } from "@/components/ui/button";

export default function FavoritesPage() {
  const { favoriteIds, isLoading, error, refreshFavorites } = useFavorites();

  const favoriteRestaurants = useMemo(
    () => getRestaurantsByIds(favoriteIds),
    [favoriteIds]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Favorites
        </h1>
        <p className="mt-2 text-ink-soft">
          Places you&apos;ve saved to come back to later.
        </p>
      </div>

      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-white/50 px-6 py-4">
          <p className="text-sm text-ink-soft">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void refreshFavorites()}>
            Try again
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/50 px-6 py-20 text-center">
          <p className="text-sm text-ink-soft">Loading your favorites…</p>
        </div>
      ) : favoriteRestaurants.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/50 px-6 py-20 text-center">
          <span className="text-4xl">🍽️</span>
          <h3 className="mt-4 font-display text-xl font-bold text-ink">No favorites yet</h3>
          <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
            Tap the heart on any place to save it here.
          </p>
          <Link
            href="/restaurants"
            className="mt-5 inline-flex h-9 items-center justify-center rounded-full border border-line bg-transparent px-4 text-xs font-semibold text-ink hover:bg-paper-dim"
          >
            Discover places
          </Link>
        </div>
      ) : (
        <div className="mt-8">
          <p className="mb-5 text-sm text-ink-soft">
            <span className="font-semibold text-ink">{favoriteRestaurants.length}</span>{" "}
            {favoriteRestaurants.length === 1 ? "place saved" : "places saved"}
          </p>
          <RestaurantGrid restaurants={favoriteRestaurants} />
        </div>
      )}
    </div>
  );
}
