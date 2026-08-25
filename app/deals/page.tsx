"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/search-bar";
import { DealFilters } from "@/components/deal-filters";
import { DealGrid } from "@/components/deal-grid";
import { DealCard } from "@/components/deal-card";
import {
  getDeals,
  getRestaurants,
  getDealsByCategory,
  getBestValueDeals,
  getBiggestSavingsDeals,
  getExpiringDeals,
} from "@/lib/data";
import { sortByValueScore } from "@/services/deals";
import { type DealCategoryKey } from "@/types";

export default function DealsPage() {
  const allDeals = useMemo(() => getDeals(), []);
  const allRestaurants = useMemo(() => getRestaurants(), []);
  const restaurantsById = useMemo(() => new Map(allRestaurants.map((r) => [r.id, r])), [allRestaurants]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DealCategoryKey>("all");

  const filteredDeals = useMemo(() => {
    const byCategory = getDealsByCategory(category, query);
    return sortByValueScore(byCategory, restaurantsById);
  }, [category, query, restaurantsById]);

  const bestValueDeals = useMemo(() => getBestValueDeals(3), []);
  const biggestSavingsDeals = useMemo(() => getBiggestSavingsDeals(3), []);
  const nearYouDeals = useMemo(
    () =>
      [...allDeals]
        .filter((d) => (restaurantsById.get(d.restaurantId)?.distanceKm ?? 99) <= 3)
        .sort((a, b) => (restaurantsById.get(a.restaurantId)?.distanceKm ?? 0) - (restaurantsById.get(b.restaurantId)?.distanceKm ?? 0))
        .slice(0, 3),
    [allDeals, restaurantsById]
  );
  const expiringDeals = useMemo(() => getExpiringDeals(3), []);

  const bestDealId = bestValueDeals[0]?.id;

  function clearFilters() {
    setCategory("all");
    setQuery("");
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

      <div className="mt-6">
        <DealFilters active={category} onChange={setCategory} />
      </div>

      {/* Best value right now */}
      {category === "all" && !query && bestValueDeals.length > 0 && (
        <Section title="🔥 Best value right now" subtitle="Balances real savings with rating and popularity — not just the biggest discount.">
          <DealRow deals={bestValueDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
        </Section>
      )}

      {/* Biggest savings */}
      {category === "all" && !query && biggestSavingsDeals.length > 0 && (
        <Section title="💰 Biggest savings">
          <DealRow deals={biggestSavingsDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
        </Section>
      )}

      {/* Near you */}
      {category === "all" && !query && nearYouDeals.length > 0 && (
        <Section title="📍 Deals near you">
          <DealRow deals={nearYouDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
        </Section>
      )}

      {/* Ending soon */}
      {category === "all" && !query && expiringDeals.length > 0 && (
        <Section title="⏰ Ending soon">
          <DealRow deals={expiringDeals} restaurantsById={restaurantsById} bestDealId={bestDealId} />
        </Section>
      )}

      {/* Main filtered grid */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">
            {category === "all" ? "All deals" : "Filtered deals"}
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
  deals: ReturnType<typeof getDeals>;
  restaurantsById: Map<string, ReturnType<typeof getRestaurants>[number]>;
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
