"use client";

import Link from "next/link";
import { UserRound, Heart, Scale, MapPin, Shield, Info, ArrowRight } from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";

export default function ProfilePage() {
  const { favoriteIds } = useFavorites();
  const { selectedIds } = useCompare();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-dim px-3 py-1 text-xs font-semibold text-ink-soft">
          <UserRound className="h-3.5 w-3.5 text-curry-600" />
          <span>Local Food Passport</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          Your Profile &amp; Saved Data
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft">
          Khao Hatke is designed to be local-first, fast, and privacy-conscious. You don&apos;t need an account, password,
          or social login to save places or compare bills.
        </p>
      </div>

      {/* Honest Local-First Notice Banner */}
      <div className="glass-card mt-8 flex items-start gap-3 rounded-3xl border border-curry/30 bg-curry/10 p-5 shadow-sm backdrop-blur-md">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-curry" />
        <div className="text-xs sm:text-sm text-ink-soft leading-relaxed">
          <strong className="text-ink font-semibold">Local-First Storage Active:</strong> All your saved favorites and
          comparison items are stored locally in your browser storage. No tracking cookies or cloud credentials are
          required.
        </div>
      </div>

      {/* Activity / Stats Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Saved Favorites Card */}
        <div className="glass-card flex flex-col justify-between rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/30">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                <Heart className="h-5 w-5 fill-rose-500/30" />
              </span>
              <span className="font-display text-3xl font-extrabold text-ink">{favoriteIds.length}</span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">Saved Favorites</h3>
            <p className="mt-1 text-xs text-ink-soft leading-relaxed">
              {favoriteIds.length === 0
                ? "You haven't saved any restaurants yet. Tap the heart icon on any place to bookmark it."
                : `You have ${favoriteIds.length} place${favoriteIds.length === 1 ? "" : "s"} bookmarked to revisit.`}
            </p>
          </div>
          <Link
            href="/favorites"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>View your favorites</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Active Comparisons Card */}
        <div className="glass-card flex flex-col justify-between rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/30">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-curry/15 border border-curry/30 text-curry">
                <Scale className="h-5 w-5" />
              </span>
              <span className="font-display text-3xl font-extrabold text-ink">{selectedIds.length}</span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">Comparison Queue</h3>
            <p className="mt-1 text-xs text-ink-soft leading-relaxed">
              {selectedIds.length === 0
                ? "No places currently staged for side-by-side comparison."
                : `Comparing ${selectedIds.length} restaurant${selectedIds.length === 1 ? "" : "s"} side-by-side.`}
            </p>
          </div>
          <Link
            href="/compare"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>Open comparison table</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Preferences & Regions */}
      <div className="glass-card mt-10 rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 backdrop-blur-md">
        <h3 className="font-display text-base font-bold text-ink">Service Region &amp; City Selection</h3>
        <p className="mt-1 text-xs text-ink-soft">
          Khao Hatke currently benchmarks restaurants, menu items, and delivery pricing across:
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {["Chandigarh", "Mohali", "Panchkula", "Delhi"].map((city) => (
            <Link
              key={city}
              href={`/restaurants?city=${encodeURIComponent(city)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-ink transition-all hover:border-chili/40 hover:bg-white/10 hover:text-white"
            >
              <MapPin className="h-3.5 w-3.5 text-chili" />
              <span>{city}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
