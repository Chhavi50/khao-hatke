"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useCompare } from "@/components/compare-provider";
import { getBestValueAnalysis } from "@/services/compare";
import { CompareHeader } from "@/components/compare-header";
import { CompareStatusNotices } from "@/components/compare-status-notices";
import { CompareEmptyState, CompareSimilarSuggestions } from "@/components/compare-empty-state";
import { BestMatchCard } from "@/components/best-match-card";
import { ComparisonTable } from "@/components/comparison-table";
import { CostCalculatorCard } from "@/components/cost-calculator-card";
import { CustomDishComparison } from "@/components/custom-dish-comparison";
import { MAX_COMPARE, type CompareBundleItem, type Restaurant } from "@/types";

export default function ComparePage() {
  const { selectedIds, addToCompare, removeFromCompare, clearCompare } = useCompare();

  const [bundles, setBundles] = useState<CompareBundleItem[]>([]);
  const [availableRestaurants, setAvailableRestaurants] = useState<Restaurant[]>([]);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Automatically stage any restaurant requested via URL e.g. /compare?add=r3
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toAdd = params.get("add") || params.get("id");
    if (toAdd && !selectedIds.includes(toAdd)) {
      addToCompare(toAdd);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [selectedIds, addToCompare]);

  const loadComparisonData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (selectedIds.length > 0) query.set("ids", selectedIds.join(","));
      query.set("options", "true");

      const res = await fetch(`/api/compare?${query.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Could not load live comparison data.");

      const data = (await res.json()) as {
        items?: CompareBundleItem[];
        missingIds?: string[];
        availableRestaurants?: Restaurant[];
      };

      setBundles(data.items || []);
      setMissingIds(data.missingIds || []);
      setAvailableRestaurants(data.availableRestaurants || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load comparison data.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedIds]);

  useEffect(() => {
    void loadComparisonData();
  }, [loadComparisonData]);

  const restaurants = useMemo(() => bundles.map((b) => b.restaurant), [bundles]);
  const bestValue = useMemo(() => getBestValueAnalysis(bundles), [bundles]);
  const suggestions = useMemo(() => availableRestaurants.slice(0, 3), [availableRestaurants]);

  const addableOptions = useMemo(() => {
    const currentSet = new Set(restaurants.flatMap((r) => [r.id, r.slug].filter(Boolean)));
    return availableRestaurants.filter((r) => !currentSet.has(r.id) && !currentSet.has(r.slug));
  }, [availableRestaurants, restaurants]);

  const quickComparables = useMemo(() => {
    if (restaurants.length !== 1) return [];
    const current = restaurants[0];
    return addableOptions
      .filter((r) => r.category === current.category || r.cuisines.some((c) => current.cuisines.includes(c)))
      .slice(0, 2);
  }, [restaurants, addableOptions]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <CompareHeader
        restaurantsCount={restaurants.length}
        addableOptions={addableOptions}
        onAddRestaurant={addToCompare}
      />

      <CompareStatusNotices
        missingIds={missingIds}
        onRemoveMissingIds={(ids) => ids.forEach((id) => removeFromCompare(id))}
        error={error}
        onRetry={() => void loadComparisonData()}
      />

      {isLoading ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#18130E]/60 px-6 py-20 text-center backdrop-blur-md">
          <Loader2 className="h-6 w-6 animate-spin text-chili" />
          <p className="mt-3 text-sm text-ink-soft">Loading live MongoDB comparison data...</p>
        </div>
      ) : restaurants.length === 0 ? (
        <CompareEmptyState suggestions={suggestions} />
      ) : (
        <div className="mt-8 space-y-8">
          {bestValue && restaurants.length > 1 && <BestMatchCard match={bestValue} />}

          <ComparisonTable
            restaurants={restaurants}
            bundles={bundles}
            onRemove={removeFromCompare}
            bestValueId={bestValue?.restaurant.id}
          />

          <CostCalculatorCard bundles={bundles} />

          <CustomDishComparison bundles={bundles} />

          {restaurants.length === 1 && quickComparables.length > 0 && (
            <CompareSimilarSuggestions
              currentRestaurant={restaurants[0]}
              quickComparables={quickComparables}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/restaurants" className="text-sm font-semibold text-chili hover:underline">
              {restaurants.length < MAX_COMPARE ? "Add another restaurant →" : "Manage your restaurants →"}
            </Link>
            <button type="button" onClick={clearCompare} className="text-sm font-semibold text-ink-soft hover:text-ink">
              Clear comparison
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
