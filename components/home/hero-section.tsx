import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Scale } from "lucide-react";
import { SearchBar } from "@/components/search-bar";
import { formatINR } from "@/lib/utils";
import type { Restaurant } from "@/types";

const DEFAULT_SUGGESTED_SEARCHES = [
  "Wood-fired Pizza",
  "Butter Chicken",
  "Truffle Burger",
  "Cold Coffee",
  "Breakfast",
  "Study Cafes",
];

interface HeroSectionProps {
  featuredRestaurant: Restaurant;
  suggestedSearches?: string[];
}

export function HeroSection({
  featuredRestaurant,
  suggestedSearches = DEFAULT_SUGGESTED_SEARCHES,
}: HeroSectionProps) {
  // Calculate direct in-store price vs delivery app price
  const directPrice = featuredRestaurant.bestPrice ?? 189;
  const deliveryPrice = featuredRestaurant.listedPrice ?? 261;
  const savings = deliveryPrice - directPrice;

  return (
    <section className="relative px-4 pt-10 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Core Value Proposition */}
          <div className="text-center lg:col-span-7 lg:text-left">
            {/* Status Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-xs font-semibold text-orange-400 shadow-glow-orange backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500"></span>
              </span>
              <span className="tracking-wide">LIVE DATA · TRICITY &amp; DELHI RADIUS</span>
            </div>

            {/* Main Headline */}
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl xl:text-7xl leading-[1.06]">
              Every restaurant.{" "}
              <span className="block bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_4px_30px_rgba(249,115,22,0.4)]">
                Compared.
              </span>
              Right now.
            </h1>

            {/* Supporting Copy */}
            <p className="mt-4 text-base leading-relaxed text-stone-300 sm:text-lg max-w-2xl mx-auto lg:mx-0">
              Stop guessing prices on your phone. Khao Hatke compares in-store printed menus, aggregator markups,
              and packaging fees side-by-side — so you walk in knowing the honest price.
            </p>

            {/* Primary Search Bar */}
            <div className="mt-7 max-w-2xl mx-auto lg:mx-0">
              <SearchBar placeholder="Search burgers, wood-fired pizza, cafes..." />
            </div>

            {/* Quick Actions & Trending Searches */}
            <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <Link
                href="/restaurants"
                className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-orange"
              >
                <span>Find Your Spot</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 hover:border-white/25 transition-all backdrop-blur-md"
              >
                <Scale className="h-4 w-4 text-orange-400" />
                <span>See Live Comparison</span>
              </Link>
            </div>

            {/* Trending Pill Tags */}
            <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <span className="text-xs font-medium text-stone-400">Trending:</span>
              {suggestedSearches.slice(0, 4).map((s) => (
                <Link
                  key={s}
                  href={`/restaurants?q=${encodeURIComponent(s)}`}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-stone-300 transition-all hover:border-orange-500/40 hover:bg-white/10 hover:text-white"
                >
                  {s}
                </Link>
              ))}
            </div>

            {/* Metrics Row */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-6 max-w-lg mx-auto lg:mx-0">
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-orange-400">50+</p>
                <p className="text-[11px] sm:text-xs text-stone-400 font-medium">Spots Audited</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-white">Up to 35%</p>
                <p className="text-[11px] sm:text-xs text-stone-400 font-medium">Meal Savings</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-400">4.8 ★</p>
                <p className="text-[11px] sm:text-xs text-stone-400 font-medium">Diner Community</p>
              </div>
            </div>
          </div>

          {/* Right Column: Floating Dark Live Showcase Mockup */}
          <div className="lg:col-span-5 relative">
            {/* Outer Glow */}
            <div className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-transparent blur-2xl" />

            {/* Floating Mockup Card */}
            <div className="relative mx-auto w-full max-w-sm sm:max-w-md rounded-3xl border border-white/15 bg-gradient-to-b from-[#1E1813]/95 via-[#14110E]/95 to-[#0E0C0A]/95 p-4 sm:p-5 shadow-2xl backdrop-blur-2xl">
              {/* Mockup Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-stone-300">Live Dine-In vs Delivery</span>
                </div>
                <span className="rounded-full bg-red-500/20 border border-red-500/30 px-2 py-0.5 text-[10px] font-bold text-red-400 uppercase">
                  ● LIVE
                </span>
              </div>

              {/* Main Showcase Item */}
              <div className="relative mt-3.5 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10">
                <Image
                  src={featuredRestaurant.image}
                  alt={featuredRestaurant.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                {/* Floating savings pill */}
                <div className="absolute top-3 left-3 rounded-full border border-orange-500/50 bg-black/75 px-3 py-1 text-xs font-bold text-orange-400 backdrop-blur-md shadow-glow-orange">
                  Save ₹72 (28%)
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                  <div>
                    <p className="font-display text-base font-bold text-white">{featuredRestaurant.name}</p>
                    <p className="text-xs text-stone-300">{featuredRestaurant.cuisines[0]} · {featuredRestaurant.city}</p>
                  </div>
                  <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-bold text-black">
                    ★ {featuredRestaurant.rating}
                  </span>
                </div>
              </div>

              {/* Price Breakdown Component */}
              <div className="mt-3.5 space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-stone-300">
                    <span>🍽️</span> Direct Dine-In
                  </span>
                  <span className="price-mono font-bold text-emerald-400 text-sm">
                    {formatINR(directPrice)} <span className="text-[10px] uppercase font-sans text-emerald-500/90 font-bold ml-1">Lowest</span>
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] pt-1.5">
                  <span className="flex items-center gap-1.5 text-stone-400">
                    <span>🛵</span> Delivery Apps
                  </span>
                  <span className="price-mono font-medium text-stone-400 line-through text-sm">
                    {formatINR(deliveryPrice)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] pt-1.5 text-orange-400 font-semibold">
                  <span>Net Takeaway/Dine-in Savings:</span>
                  <span className="font-bold price-mono text-sm">
                    +{formatINR(savings)}
                  </span>
                </div>
              </div>

              {/* Quick Interactive Links */}
              <div className="mt-3.5 flex items-center justify-between gap-2">
                <Link
                  href={`/restaurants/${featuredRestaurant.slug}#price-comparison`}
                  className="w-full text-center rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white shadow-glow-orange hover:bg-orange-600 transition-colors"
                >
                  Compare Menu Prices
                </Link>
                <Link
                  href={`/compare?add=${featuredRestaurant.id}`}
                  className="w-full text-center rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-stone-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  Add to Compare
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

