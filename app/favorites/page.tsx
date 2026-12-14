"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Scale } from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";
import { RestaurantGrid } from "@/components/restaurant-grid";
import { getRestaurantsByIds, fetchRestaurantsByIds, getRestaurantById } from "@/lib/data";
import { MAX_COMPARE, type Restaurant } from "@/types";

export default function FavoritesPage() {
  const router = useRouter();
  const { favoriteIds, isAuthenticated, isLoading, error, refreshFavorites } = useFavorites();
  const { addToCompare } = useCompare();
  const [resolvedDynamic, setResolvedDynamic] = useState<Restaurant[]>([]);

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

  function handleCompareAllFavorites() {
    for (const r of favoriteRestaurants.slice(0, MAX_COMPARE)) {
      addToCompare(r.id);
    }
    router.push("/compare");
  }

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
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-chili/30 bg-chili/10 px-6 py-4 text-xs text-chili">
          <p className="text-sm text-chili font-medium">{error}</p>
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
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
          <p className="text-sm text-ink-soft">Loading your favorites…</p>
        </div>
      ) : !isAuthenticated ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
          <span className="text-4xl">🔒</span>
          <h3 className="mt-4 font-display text-xl font-bold text-ink">Sign in to view your favorites</h3>
          <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
            Your saved restaurants belong to your Khao Hatke account so they stay private and synced.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login?redirect=/favorites"
              className="orange-glow-btn inline-flex h-10 items-center justify-center rounded-full px-6 text-xs font-bold text-white shadow-glow-orange"
            >
              Sign In
            </Link>
            <Link
              href="/signup?redirect=/favorites"
              className="inline-flex h-10 items-center justify-center rounded-full border border-white/15 bg-white/5 px-6 text-xs font-semibold text-ink hover:bg-white/10"
            >
              Create Account
            </Link>
          </div>
        </div>
      ) : favoriteRestaurants.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
          <span className="text-4xl">🍽️</span>
          <h3 className="mt-4 font-display text-xl font-bold text-ink">No favorites yet</h3>
          <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
            Tap the heart on any place to bookmark it here for quick access.
          </p>
          <Link
            href="/restaurants"
            className="orange-glow-btn mt-6 inline-flex h-10 items-center justify-center rounded-full px-6 text-xs font-bold text-white shadow-glow-orange"
          >
            Discover Places
          </Link>
        </div>
      ) : (
        <div className="mt-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-ink-soft">
              <span className="font-semibold text-ink">{favoriteRestaurants.length}</span>{" "}
              {favoriteRestaurants.length === 1 ? "place saved" : "places saved"}
            </p>

            {favoriteRestaurants.length >= 2 && (
              <button
                type="button"
                onClick={handleCompareAllFavorites}
                className="orange-glow-btn flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-glow-orange"
              >
                <Scale className="h-4 w-4" />
                <span>Compare Saved Places ({Math.min(favoriteRestaurants.length, MAX_COMPARE)})</span>
              </button>
            )}
          </div>

          <RestaurantGrid restaurants={favoriteRestaurants} />
        </div>
      )}
    </div>
  );
}
