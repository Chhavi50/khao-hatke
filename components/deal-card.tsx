import Image from "next/image";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import type { Deal, Restaurant } from "@/types";
import { dealSavings, dealDiscountPercent, formatExpiry, isDealExpired } from "@/services/deals";
import { formatINR } from "@/lib/utils";
import { CompareButton } from "@/components/compare-button";

interface DealCardProps {
  deal: Deal;
  restaurant: Restaurant;
  highlightBest?: boolean;
}

export function DealCard({ deal, restaurant, highlightBest }: DealCardProps) {
  const savings = dealSavings(deal);
  const discountPercent = dealDiscountPercent(deal);
  const isExpired = isDealExpired(deal);

  return (
    <article className="glass-card group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#16120E]/85 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/40 hover:-translate-y-1">
      <div className="relative h-44 w-full overflow-hidden">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          sizes="(max-width: 768px) 100vw, 340px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-chili px-2.5 py-1 text-[11px] font-extrabold text-white shadow-glow-orange">
          {discountPercent}% OFF
        </span>
        {isExpired ? (
          <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-stone-300 backdrop-blur-md">
            Past Offer
          </span>
        ) : highlightBest ? (
          <span className="absolute right-3 top-3 rounded-full border border-curry/40 bg-curry/20 px-2.5 py-1 text-[11px] font-bold text-curry backdrop-blur-md">
            🔥 Best Value
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <div>
          <Link
            href={`/restaurants/${restaurant.slug || restaurant.id}`}
            className="font-display text-base font-bold leading-tight text-ink hover:text-chili transition-colors"
          >
            {restaurant.name}
          </Link>
          <p className="mt-0.5 text-xs text-ink-soft">{restaurant.cuisines.join(" · ")}</p>
        </div>

        <p className="text-sm font-semibold text-ink line-clamp-1">{deal.title}</p>

        <div className="flex items-baseline gap-2 mt-1">
          <span className="price-mono text-xs text-ink-soft line-through">
            {formatINR(deal.originalPrice)}
          </span>
          <span className="price-mono text-xl font-extrabold text-chili">{formatINR(deal.currentPrice)}</span>
          <span className="rounded-full border border-curry/30 bg-curry/15 px-2 py-0.5 text-[10px] font-bold text-curry">
            Save {formatINR(savings)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft pt-1 border-t border-white/10">
          <span className="flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
            {restaurant.rating.toFixed(1)}
            <Star className="h-3 w-3 fill-amber-300" strokeWidth={0} />
          </span>
          {typeof restaurant.distanceKm === "number" && restaurant.distanceKm > 0 && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-chili" />
              {restaurant.distanceKm.toFixed(1)} km
            </span>
          )}
          <span className="text-ink-soft/90">{deal.platform}</span>
          <span className="text-ink-soft/80">{formatExpiry(deal.expiresAt)}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <Link
            href={`/restaurants/${restaurant.slug || restaurant.id}#price-comparison`}
            className="orange-glow-btn rounded-full px-4 py-2 text-xs font-bold text-white shadow-glow-orange"
          >
            View &amp; Compare
          </Link>
          <CompareButton restaurantId={restaurant.id} restaurantName={restaurant.name} />
        </div>
      </div>
    </article>
  );
}
