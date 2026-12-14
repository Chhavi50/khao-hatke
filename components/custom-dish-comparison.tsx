"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, UtensilsCrossed, AlertTriangle, CheckCircle2, X, Sparkles } from "lucide-react";
import type { CompareBundleItem } from "@/types";
import { useCompare } from "@/components/compare-provider";
import {
  analyzeDishComparison,
  buildSelectableDishes,
  scoreDishMatch,
  type SelectableDishOption,
} from "@/services/dish-comparison";
import { ProvenanceBadge } from "@/components/cost-calculator-card";
import { formatINR } from "@/lib/utils";

interface CustomDishComparisonProps {
  bundles: CompareBundleItem[];
}

export function CustomDishComparison({ bundles }: CustomDishComparisonProps) {
  const [dishSearch, setDishSearch] = useState("");
  const {
    selectedDishes: selectedByRestaurant,
    setSelectedDish,
    setSelectedDishesMap,
  } = useCompare();

  const optionsByRestaurant = useMemo(() => {
    const map: Record<string, SelectableDishOption[]> = {};
    for (const b of bundles) {
      map[b.restaurant.id] = buildSelectableDishes(b.menu, b.priceComparisons);
    }
    return map;
  }, [bundles]);

  // Revalidate stored dish keys against live API data; prune deleted or outdated dishes
  useEffect(() => {
    if (bundles.length === 0) return;
    setSelectedDishesMap((prev) => {
      let changed = false;
      const next: Record<string, string> = {};
      const activeIds = new Set(bundles.map((b) => b.restaurant.id));

      for (const [rId, dishKey] of Object.entries(prev)) {
        if (!activeIds.has(rId)) {
          changed = true;
          continue;
        }
        const opts = optionsByRestaurant[rId] || [];
        if (opts.some((o) => o.key === dishKey)) {
          next[rId] = dishKey;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [bundles, optionsByRestaurant, setSelectedDishesMap]);

  const filteredOptionsByRestaurant = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    const map: Record<string, SelectableDishOption[]> = {};
    for (const b of bundles) {
      const all = optionsByRestaurant[b.restaurant.id] || [];
      if (!q) {
        map[b.restaurant.id] = all;
      } else {
        map[b.restaurant.id] = all.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            (d.category && d.category.toLowerCase().includes(q)) ||
            (d.description && d.description.toLowerCase().includes(q))
        );
      }
    }
    return map;
  }, [bundles, optionsByRestaurant, dishSearch]);

  const selections = useMemo(() => {
    return bundles.map((b) => {
      const opts = optionsByRestaurant[b.restaurant.id] || [];
      const selectedKey = selectedByRestaurant[b.restaurant.id];
      const dish = selectedKey ? opts.find((o) => o.key === selectedKey) ?? null : null;
      return { restaurant: b.restaurant, dish };
    });
  }, [bundles, optionsByRestaurant, selectedByRestaurant]);

  const analysis = useMemo(() => analyzeDishComparison(selections), [selections]);
  const hasAnySelection = selections.some((s) => s.dish !== null);

  function handleSelectDish(restaurantId: string, key: string) {
    setSelectedDish(restaurantId, key || null);
  }

  function handleMatchSimilar(sourceRestaurantId: string) {
    const sourceOpts = optionsByRestaurant[sourceRestaurantId] || [];
    const sourceKey = selectedByRestaurant[sourceRestaurantId];
    const sourceDish = sourceOpts.find((o) => o.key === sourceKey);
    if (!sourceDish) return;

    setSelectedDishesMap((prev) => {
      const next = { ...prev };
      for (const b of bundles) {
        if (b.restaurant.id === sourceRestaurantId) continue;
        const candidates = optionsByRestaurant[b.restaurant.id] || [];
        let best: SelectableDishOption | null = null;
        let bestScore = 0;
        for (const cand of candidates) {
          const score = scoreDishMatch(sourceDish, cand);
          if (score > bestScore) {
            bestScore = score;
            best = cand;
          }
        }
        if (best && bestScore >= 50) {
          next[b.restaurant.id] = best.key;
        }
      }
      return next;
    });
  }

  if (bundles.length === 0) return null;

  return (
    <section
      aria-label="Custom Dish-to-Dish Comparison"
      className="rounded-3xl border border-white/10 bg-[#16120E]/85 p-5 sm:p-6 shadow-card backdrop-blur-md space-y-5"
    >
      {/* Header & Global Dish Search */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <UtensilsCrossed className="h-4.5 w-4.5 text-chili" />
            <span>Compare Specific Dishes Across Restaurants</span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            Search menu items and pick a dish from each restaurant. Differently sized portions are never treated as equal without standardized units.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft/60" />
          <input
            type="search"
            value={dishSearch}
            onChange={(e) => setDishSearch(e.target.value)}
            placeholder="Search dishes (e.g., Pizza, Coffee)..."
            aria-label="Search dishes across compared restaurants"
            className="w-full rounded-full border border-white/15 bg-[#100C09] py-2 pl-9 pr-4 text-xs text-ink placeholder:text-ink-soft/50 focus:border-chili focus:outline-none"
          />
        </div>
      </div>

      {/* Per-Restaurant Dish Selectors */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {bundles.map((b, idx) => {
          const rId = b.restaurant.id;
          const allOpts = optionsByRestaurant[rId] || [];
          const filteredOpts = filteredOptionsByRestaurant[rId] || [];
          const selectedKey = selectedByRestaurant[rId] || "";
          const selectedDish = allOpts.find((o) => o.key === selectedKey) ?? null;

          return (
            <div
              key={rId}
              className="rounded-2xl border border-white/10 bg-[#120E0B]/90 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-xs font-bold text-ink truncate">{b.restaurant.name}</p>
                {selectedDish && (
                  <button
                    type="button"
                    onClick={() => handleSelectDish(rId, "")}
                    aria-label={`Clear dish selection for ${b.restaurant.name}`}
                    className="inline-flex items-center gap-1 text-[11px] text-ink-soft hover:text-chili"
                  >
                    <X className="h-3 w-3" /> Clear
                  </button>
                )}
              </div>

              {allOpts.length === 0 ? (
                <p className="text-xs text-ink-soft/80 italic">No menu items listed for this restaurant.</p>
              ) : (
                <>
                  <select
                    aria-label={`Select dish for ${b.restaurant.name}`}
                    value={selectedKey}
                    onChange={(e) => handleSelectDish(rId, e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#1A1410] px-3 py-2 text-xs text-ink focus:border-chili focus:outline-none"
                  >
                    <option value="">
                      {filteredOpts.length === 0
                        ? "No dishes match your search"
                        : `-- Select a dish (${filteredOpts.length}) --`}
                    </option>
                    {filteredOpts.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.name}
                        {opt.servingSize ? ` (${opt.servingSize})` : ""}
                        {opt.price !== null ? ` — ${formatINR(opt.price)}` : " — Price unavailable"}
                      </option>
                    ))}
                  </select>

                  {selectedDish && idx === 0 && bundles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleMatchSimilar(rId)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Match similar dish on other restaurants</span>
                    </button>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Dish Comparison View */}
      {hasAnySelection && (
        <div className="space-y-4">
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {analysis.entries.map((entry) => {
              const isWinner = analysis.winnerRestaurantId === entry.restaurant.id;
              return (
                <div
                  key={entry.restaurant.id}
                  className={`rounded-2xl border p-4 space-y-2 text-xs bg-[#120E0B]/90 ${
                    isWinner ? "border-curry/50" : "border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-ink">{entry.restaurant.name}</span>
                    {entry.dish ? (
                      <ProvenanceBadge status={entry.dish.provenance} label={entry.dish.provenanceLabel} />
                    ) : (
                      <span className="text-ink-soft">No dish selected</span>
                    )}
                  </div>
                  {entry.dish ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="text-ink-soft block">Dish</span>
                        <span className="font-semibold text-ink">{entry.dish.name}</span>
                      </div>
                      <div>
                        <span className="text-ink-soft block">Price</span>
                        <span className="font-bold text-chili">
                          {entry.dish.price !== null ? formatINR(entry.dish.price) : "Unavailable"}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-soft block">Portion</span>
                        <span className="text-ink">{entry.dish.servingSize || "Unspecified"}</span>
                      </div>
                      <div>
                        <span className="text-ink-soft block">Per 100g/ml</span>
                        <span className="text-ink">
                          {entry.pricePer100Unit !== null && entry.unitLabel
                            ? `${formatINR(entry.pricePer100Unit)} / ${entry.unitLabel}`
                            : "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-soft block">Availability</span>
                        <span className={entry.dish.isAvailable ? "text-emerald-400" : "text-rose-400"}>
                          {entry.dish.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-soft block">Updated</span>
                        <span className="text-ink-soft">{entry.dish.lastUpdated || "N/A"}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-ink-soft">Choose a dish above to compare.</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Comparison Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-white/10 bg-[#120E0B]/90">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wider text-ink-soft">
                  <th className="p-3">Restaurant</th>
                  <th className="p-3">Dish</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Portion Size</th>
                  <th className="p-3">Per 100g / 100ml</th>
                  <th className="p-3">Provenance</th>
                  <th className="p-3">Last Updated</th>
                  <th className="p-3">Availability</th>
                </tr>
              </thead>
              <tbody>
                {analysis.entries.map((entry) => {
                  const isWinner = analysis.winnerRestaurantId === entry.restaurant.id;
                  return (
                    <tr
                      key={entry.restaurant.id}
                      className={`border-t border-white/10 ${isWinner ? "bg-curry/10" : ""}`}
                    >
                      <td className="p-3 font-semibold text-ink">{entry.restaurant.name}</td>
                      <td className="p-3 text-ink">
                        {entry.dish ? (
                          <div>
                            <span className="font-semibold">{entry.dish.name}</span>
                            {entry.dish.category && (
                              <span className="ml-1.5 text-[10px] text-ink-soft">({entry.dish.category})</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-ink-soft italic">No dish selected</span>
                        )}
                      </td>
                      <td className="p-3 price-mono font-bold text-chili">
                        {entry.dish?.price !== null && entry.dish?.price !== undefined
                          ? formatINR(entry.dish.price)
                          : "Unavailable"}
                      </td>
                      <td className="p-3 text-ink-soft">
                        {entry.dish?.servingSize || "Unspecified"}
                      </td>
                      <td className="p-3 price-mono text-ink">
                        {entry.pricePer100Unit !== null && entry.unitLabel
                          ? `${formatINR(entry.pricePer100Unit)} / ${entry.unitLabel}`
                          : "N/A"}
                      </td>
                      <td className="p-3">
                        {entry.dish ? (
                          <ProvenanceBadge status={entry.dish.provenance} label={entry.dish.provenanceLabel} />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-3 text-ink-soft">{entry.dish?.lastUpdated || "N/A"}</td>
                      <td className="p-3">
                        {entry.dish ? (
                          <span
                            className={`font-semibold ${
                              entry.dish.isAvailable ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {entry.dish.isAvailable ? "Available" : "Unavailable"}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Portion Variance Warning */}
          {analysis.portionMismatchWarning && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <span>{analysis.portionMismatchWarning}</span>
            </div>
          )}

          {/* Value Analysis Result or Insufficient Data Notice */}
          {analysis.canDeclareWinner && analysis.cheapestPrice !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-curry/40 bg-curry/15 px-5 py-3.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-curry">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {analysis.winnerRestaurantId
                    ? `Best Dish Value: ${
                        analysis.entries.find((e) => e.restaurant.id === analysis.winnerRestaurantId)?.restaurant
                          .name
                      } (${formatINR(analysis.cheapestPrice)}${
                        analysis.comparisonBasis === "per_100_unit"
                          ? ` / ${analysis.entries.find((e) => e.unitLabel)?.unitLabel}`
                          : ""
                      })`
                    : `Equal comparable price (${formatINR(analysis.cheapestPrice)})`}
                </span>
              </div>
              {analysis.priceDifference !== null && analysis.priceDifference > 0 && (
                <span className="font-semibold text-curry">
                  Saves {formatINR(analysis.priceDifference)} ({analysis.percentageDifference}% less)
                </span>
              )}
            </div>
          ) : analysis.insufficientDataReason ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-ink-soft">
              ℹ️ {analysis.insufficientDataReason}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
