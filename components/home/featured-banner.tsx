import Link from "next/link";
import Image from "next/image";
import { Flame, ArrowRight } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { Restaurant } from "@/types";

interface FeaturedBannerProps {
  restaurant: Restaurant;
}

export function FeaturedBanner({ restaurant }: FeaturedBannerProps) {
  // Compare direct dine-in vs third-party delivery prices
  const directPrice = restaurant.bestPrice ?? 249;
  const deliveryPrice = restaurant.listedPrice ?? 349;
  const savings = deliveryPrice - directPrice;

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#241A13]/95 via-[#181310]/95 to-[#120E0C]/95 p-6 shadow-card backdrop-blur-xl sm:p-10">
        {/* Subtle warm glow inside card */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-chili/25 blur-3xl" />

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Content */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-chili/40 bg-chili/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-chili">
              <Flame className="h-3.5 w-3.5 fill-chili text-chili" />
              Featured Value Pick
            </div>

            <h3 className="mt-3 font-display text-2xl font-extrabold text-ink sm:text-4xl">
              Wood-Fired Pizza &amp; Sides Combo
            </h3>

            <p className="mt-2 text-sm sm:text-base text-ink-soft leading-relaxed max-w-xl">
              Thin-crust artisanal pizza paired with garlic knots and dip at{" "}
              <strong className="text-ink">{restaurant.name}</strong> ({restaurant.city}).
              Direct dine-in saves up to ₹100 compared to third-party delivery apps.
            </p>

            {/* Price comparison highlight strip */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-md">
                <span className="block text-[10px] uppercase tracking-wider text-ink-soft">Direct In-Store</span>
                <span className="price-mono text-lg font-extrabold text-ink">
                  {formatINR(directPrice)}
                </span>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-md">
                <span className="block text-[10px] uppercase tracking-wider text-ink-soft">Delivery Apps</span>
                <span className="price-mono text-lg font-semibold text-ink-soft line-through">
                  {formatINR(deliveryPrice)}
                </span>
              </div>

              <div className="rounded-xl border border-curry/30 bg-curry/15 px-3 py-2 text-curry font-bold text-sm">
                Save {formatINR(savings)} Direct!
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/restaurants/${restaurant.slug}`}
                className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-orange"
              >
                <span>Compare Prices</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/deals"
                className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-ink hover:bg-white/10 transition-colors"
              >
                Explore All Deals
              </Link>
            </div>
          </div>

          {/* Right Food Image */}
          <div className="relative mx-auto aspect-square w-full max-w-sm sm:max-w-md lg:col-span-5">
            <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <Image
                src={restaurant.image}
                alt={restaurant.name}
                fill
                sizes="(max-width: 1024px) 100vw, 400px"
                className="object-cover transition-transform duration-700 hover:scale-105"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                <span>{restaurant.name}</span>
                <span className="rounded-full bg-chili px-2 py-0.5 text-[11px] font-bold">
                  ⭐ {restaurant.rating}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

