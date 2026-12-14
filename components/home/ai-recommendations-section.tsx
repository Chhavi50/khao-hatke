"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Sparkles, Leaf } from "lucide-react";
import { RestaurantCard } from "@/components/restaurant-card";
import { useFavorites } from "@/components/favorites-provider";
import type { Restaurant } from "@/types";
import type { BudgetFilter } from "@/services/recommendations";

interface RecommendationItem {
  restaurant: Restaurant;
  score: number;
  reason: string;
}

const MOOD_OPTIONS = [
  { key: "all", label: "All Moods" },
  { key: "Study", label: "Study / Work" },
  { key: "Date", label: "Date Night" },
  { key: "Friends", label: "Friends" },
  { key: "Budget", label: "Best Deals" },
  { key: "Healthy", label: "Healthy" },
];

const BUDGET_OPTIONS: Array<{ key: BudgetFilter; label: string }> = [
  { key: "any", label: "Any Budget" },
  { key: "under-400", label: "Under ₹400" },
  { key: "400-800", label: "₹400 – ₹800" },
  { key: "800-plus", label: "₹800+" },
];

export function AiRecommendationsSection() {
  const { favoriteIds } = useFavorites();

  const [prompt, setPrompt] = useState("");
  const [mood, setMood] = useState("all");
  const [budget, setBudget] = useState<BudgetFilter>("any");
  const [vegOnly, setVegOnly] = useState(false);

  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [summary, setSummary] = useState(
    "Personalized picks tailored to your saved spots, mood, and budget."
  );
  const [loading, setLoading] = useState(true);

  const fetchRecommendations = useCallback(
    async (overrides?: {
      nextPrompt?: string;
      nextMood?: string;
      nextBudget?: BudgetFilter;
      nextVeg?: boolean;
    }) => {
      setLoading(true);
      try {
        const res = await fetch("/api/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: overrides?.nextPrompt ?? prompt,
            mood: overrides?.nextMood ?? mood,
            budget: overrides?.nextBudget ?? budget,
            vegOnly: overrides?.nextVeg ?? vegOnly,
            favoriteIds,
            limit: 3,
          }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.recommendations)) {
          setItems(data.recommendations);
          if (data.summary) setSummary(data.summary);
        }
      } catch {
        // Keep existing recommendations on transient network failure
      } finally {
        setLoading(false);
      }
    },
    [prompt, mood, budget, vegOnly, favoriteIds]
  );

  useEffect(() => {
    fetchRecommendations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoriteIds.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRecommendations();
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-chili/30 bg-chili/10 px-3 py-1 text-xs font-semibold text-chili-300">
              <Sparkles className="h-3.5 w-3.5 text-chili" />
              <span>AI Taste Match</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Personalized For You
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-ink-soft">{summary}</p>
          </div>
        </div>

        {/* Craving & Preference Controls */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what you're craving (e.g. cozy veg cafe under ₹500)..."
              className="flex-1 rounded-2xl border border-white/10 bg-[#120E0A] px-4 py-3 text-sm text-ink placeholder:text-ink-soft/45 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili"
            />
            <button
              type="submit"
              disabled={loading}
              className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Matching...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Get Picks</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setMood(m.key);
                  fetchRecommendations({ nextMood: m.key });
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  mood === m.key
                    ? "bg-chili text-white shadow-glow-sm"
                    : "border border-white/10 bg-white/5 text-ink-soft hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}

            <select
              value={budget}
              onChange={(e) => {
                const next = e.target.value as BudgetFilter;
                setBudget(next);
                fetchRecommendations({ nextBudget: next });
              }}
              aria-label="Filter AI picks by budget"
              className="rounded-full border border-white/10 bg-[#120E0A] px-3.5 py-1.5 text-xs font-semibold text-ink focus:border-chili focus:outline-none"
            >
              {BUDGET_OPTIONS.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                const nextVeg = !vegOnly;
                setVegOnly(nextVeg);
                fetchRecommendations({ nextVeg });
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                vegOnly
                  ? "border border-curry/50 bg-curry/15 text-curry-400"
                  : "border border-white/10 bg-white/5 text-ink-soft hover:text-ink"
              }`}
            >
              <Leaf className="h-3.5 w-3.5" />
              <span>Veg Only</span>
            </button>
          </div>
        </form>

        {/* Results */}
        {loading && items.length === 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-3xl border border-white/10 bg-white/5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#120E0A] p-6 text-center text-xs text-ink-soft">
            No exact matches for that combination. Try broadening your mood or budget filter.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {items.map(({ restaurant, reason }) => (
              <div key={restaurant.id} className="flex flex-col gap-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-turmeric/30 bg-turmeric/10 px-3 py-1 text-[11px] font-medium text-amber-300">
                  <Sparkles className="h-3 w-3 shrink-0 text-turmeric" />
                  <span className="truncate">{reason}</span>
                </div>
                <RestaurantCard restaurant={restaurant} className="flex-1" />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
