"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/search-bar";
import { DealFilters } from "@/components/deal-filters";
import { DealGrid } from "@/components/deal-grid";
import { DealCard } from "@/components/deal-card";
import {
  filterDealsByCategory,
  isDealExpired,
  searchDeals,
  sortByDiscount,
  sortByExpiry,
  sortByPrice,
  sortBySavings,
  sortByValueScore,
} from "@/services/deals";
import type { Deal, DealCategoryKey, DealSortKey, Restaurant } from "@/types";

interface DealBrowserProps {
  initialDeals: Deal[];
  restaurants: Restaurant[];
}

export function DealBrowser({ initialDeals, restaurants }: DealBrowserProps) {
  const restaurantsById = useMemo(() => {
    const map = new Map<string, Restaurant>();
    for (const r of restaurants) {
      map.set(r.id, r);
      if (r.slug) map.set(r.slug, r);
    }
    return map;
  }, [restaurants]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DealCategoryKey>("all");
  const [cuisineFilter, setCuisineFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<DealSortKey>("best-value");
  const [showExpired, setShowExpired] = useState(false);

  // Only deals tied to existing published restaurants
  const validDeals = useMemo(
    () => initialDeals.filter((d) => restaurantsById.has(d.restaurantId)),
    [initialDeals, restaurantsById]
  );

  const activeDeals = useMemo(() => validDeals.filter((d) => !isDealExpired(d)), [validDeals]);
  const expiredDeals = useMemo(() => validDeals.filter((d) => isDealExpired(d)), [validDeals]);

  const availableCuisines = useMemo(() => {
    const set = new Set<string>();
    for (const d of activeDeals) {
      const r = restaurantsById.get(d.restaurantId);
      for (const c of r?.cuisines || []) set.add(c);
    }
    return Array.from(set).sort();
  }, [activeDeals, restaurantsById]);

  const filteredDeals = useMemo(() => {
    const pool = showExpired ? validDeals : activeDeals;
    const searched = searchDeals(pool, restaurantsById, query);
    const byCategory = filterDealsByCategory(searched, restaurantsById, category);
    const byCuisine =
      cuisineFilter === "all"
        ? byCategory
        : byCategory.filter((d) =>
            restaurantsById
              .get(d.restaurantId)
              ?.cuisines.some((c) => c.toLowerCase() === cuisineFilter.toLowerCase())
          );

    switch (sortKey) {
      case "biggest-discount":
        return sortByDiscount(byCuisine);
      case "lowest-price":
        return sortByPrice(byCuisine);
      case "ending-soon":
        return sortByExpiry(byCuisine);
      case "best-value":
      default:
        return sortByValueScore(byCuisine, restaurantsById);
    }
  }, [showExpired, validDeals, activeDeals, restaurantsById, query, category, cuisineFilter, sortKey]);

  const bestValueDeals = useMemo(() => sortByValueScore(activeDeals, restaurantsById).slice(0, 3), [activeDeals, restaurantsById]);
  const biggestSavingsDeals = useMemo(() => sortBySavings(activeDeals).slice(0, 3), [activeDeals]);
  const nearYouDeals = useMemo(
    () =>
      [...activeDeals]
        .filter((d) => (restaurantsById.get(d.restaurantId)?.distanceKm ?? 99) <= 3)
        .sort((a, b) => (restaurantsById.get(a.restaurantId)?.distanceKm ?? 0) - (restaurantsById.get(b.restaurantId)?.distanceKm ?? 0))
        .slice(0, 3),
    [activeDeals, restaurantsById]
  );
  const expiringDeals = useMemo(() => sortByExpiry(activeDeals).slice(0, 3), [activeDeals]);

  const bestDealId = bestValueDeals[0]?.id;

  function clearFilters() {
    setCategory("all");
    setCuisineFilter("all");
    setQuery("");
    setSortKey("best-value");
    setShowExpired(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Today&rsquo;s best food deals
        </h1>
        <p className="mt-2 text-ink-soft">Khao Hatke finds the offers and prices worth checking out.</p>
      </div>

      <div className="mt-6 max-w-3xl">
        <SearchBar
          value={query}
          onValueChange={setQuery}
          placeholder="Search deals, restaurants, cuisines..."
          showSuggestions={false}
        />
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <DealFilters active={category} onChange={setCategory} />

        <div className="flex flex-wrap items-center gap-2.5">
          {availableCuisines.length > 0 && (
            <select
              aria-label="Filter deals by cuisine"
              value={cuisineFilter}
              onChange={(e) => setCuisineFilter(e.target.value)}
              className="rounded-full border border-white/10 bg-[#16120E] px-3.5 py-2 text-xs font-medium text-ink focus:border-chili focus:outline-none"
            >
              <option value="all">All Cuisines</option>
              {availableCuisines.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Sort deals"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as DealSortKey)}
            className="rounded-full border border-white/10 bg-[#16120E] px-3.5 py-2 text-xs font-medium text-ink focus:border-chili focus:outline-none"
          >
            <option value="best-value">Sort: Best Value</option>
            <option value="biggest-discount">Sort: Biggest Discount (%)</option>
            <option value="lowest-price">Sort: Lowest Price</option>
            <option value="ending-soon">Sort: Ending Soon</option>
          </select>

          {expiredDeals.length > 0 && (
            <button
              type="button"
              onClick={() => setShowExpired((prev) => !prev)}
              aria-pressed={showExpired}
              className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                showExpired
                  ? "border-chili bg-chili/20 text-white"
                  : "border-white/10 bg-white/5 text-ink-soft hover:text-ink"
              }`}
            >
              {showExpired ? "Hiding Expired Off" : `Past Offers (${expiredDeals.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Curated sections when viewing default active deals */}
      {category === "all" && cuisineFilter === "all" && !query && !showExpired && (
        <>
          {bestValueDeals.length > 0 && (
            <Section
              title="🔥 Best value right now"
              subtitle="Balances real savings with rating and popularity — not just the biggest discount."
            >
              <DealRow deals={bestValueDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
            </Section>
          )}

          {biggestSavingsDeals.length > 0 && (
            <Section title="💰 Biggest savings">
              <DealRow deals={biggestSavingsDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
            </Section>
          )}

          {nearYouDeals.length > 0 && (
            <Section title="📍 Deals near you">
              <DealRow deals={nearYouDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
            </Section>
          )}

          {expiringDeals.length > 0 && (
            <Section title="⏰ Ending soon">
              <DealRow deals={expiringDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
            </Section>
          )}
        </>
      )}

      {/* Main filtered grid */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">
            {showExpired ? "All deals (including expired)" : category === "all" ? "All active deals" : "Filtered deals"}
          </h2>
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">{filteredDeals.length}</span>{" "}
            {filteredDeals.length === 1 ? "deal" : "deals"}
          </p>
        </div>
        <div className="mt-4">
          <DealGrid
            deals={filteredDeals}
            restaurantsById={restaurantsById}
            bestDealId={bestDealId}
            onClearFilters={clearFilters}
          />
        </div>
      </section>

      <p className="mt-10 text-center text-xs text-ink-soft">
        Compare more restaurants at once? Head to{" "}
        <Link href="/compare" className="font-semibold text-chili hover:underline">
          /compare
        </Link>
        .
      </p>
    </div>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DealRow({
  deals,
  restaurantsById,
  bestDealId,
}: {
  deals: Deal[];
  restaurantsById: Map<string, Restaurant>;
  bestDealId?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {deals.map((deal) => {
        const restaurant = restaurantsById.get(deal.restaurantId);
        if (!restaurant) return null;
        return (
          <DealCard key={deal.id} deal={deal} restaurant={restaurant} highlightBest={deal.id === bestDealId} />
        );
      })}
    </div>
  );
}
