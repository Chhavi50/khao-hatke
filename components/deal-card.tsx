import Image from "next/image";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import type { Deal, Restaurant } from "@/types";
import { dealSavings, dealDiscountPercent, formatExpiry } from "@/services/deals";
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

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white/60 shadow-card transition-transform hover:-translate-y-0.5">
      <div className="relative h-40 w-full overflow-hidden">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          sizes="(max-width: 768px) 100vw, 340px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-chili px-2.5 py-1 text-[11px] font-bold text-paper">
          {discountPercent}% OFF
        </span>
        {highlightBest && (
          <span className="absolute right-3 top-3 rounded-full bg-curry-500 px-2.5 py-1 text-[11px] font-bold text-paper">
            🟢 Best deal
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <Link
            href={`/restaurants/${restaurant.slug}`}
            className="font-display text-base font-semibold leading-tight text-ink hover:text-chili"
          >
            {restaurant.name}
          </Link>
          <p className="mt-0.5 text-xs text-ink-soft">{restaurant.cuisines.join(" · ")}</p>
        </div>

        <p className="text-sm font-semibold text-ink">{deal.title}</p>

        <div className="flex items-baseline gap-2">
          <span className="price-mono text-xs text-ink-soft line-through">
            {formatINR(deal.originalPrice)}
          </span>
          <span className="price-mono text-lg font-bold text-ink">{formatINR(deal.currentPrice)}</span>
          <span className="ticket-stub bg-curry-50 px-2 py-0.5 text-[11px] font-bold text-curry-600">
            Save {formatINR(savings)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
          <span className="flex items-center gap-1 rounded-md bg-turmeric-600 px-1.5 py-0.5 text-[11px] font-bold text-paper">
            {restaurant.rating.toFixed(1)}
            <Star className="h-3 w-3 fill-paper" strokeWidth={0} />
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {restaurant.distanceKm} km
          </span>
          <span>{deal.platform}</span>
          <span>Ends {formatExpiry(deal.expiresAt)}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Link
            href={`/restaurants/${restaurant.slug}`}
            className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-paper hover:bg-ink/90"
          >
            View restaurant
          </Link>
          <CompareButton restaurantId={restaurant.id} restaurantName={restaurant.name} />
        </div>
      </div>
    </article>
  );
}
