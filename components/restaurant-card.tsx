"use client";

import Image from "next/image";
import Link from "next/link";
import { MapPin, Heart } from "lucide-react";
import type { Restaurant } from "@/types";
import { Rating } from "@/components/rating";
import { DealBadge } from "@/components/deal-badge";
import { CompareButton } from "@/components/compare-button";
import { useFavorites } from "@/components/favorites-provider";
import { DataSourceBadge } from "@/components/data-source-badge";
import { cn } from "@/lib/utils";

interface RestaurantCardProps {
  restaurant: Restaurant;
  className?: string;
}

export function RestaurantCard({ restaurant, className }: RestaurantCardProps) {
  const {
    id,
    slug,
    name,
    image,
    cuisines,
    city,
    distanceKm,
    rating,
    reviewCount,
    priceForTwo,
    bestPrice,
    listedPrice,
    openNow,
    listingSource,
    photoAttributions,
  } = restaurant;

  const { isFavorited, toggleFavorite } = useFavorites();
  const saved = isFavorited(id);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white/60 shadow-card transition-transform hover:-translate-y-0.5",
        className
      )}
    >
      <div className="relative h-44 w-full overflow-hidden bg-paper-dim">
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, 340px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <DataSourceBadge source={listingSource} compact />
          {!openNow && (
            <span className="rounded-full bg-ink/85 px-2.5 py-0.5 text-[10px] font-semibold text-paper">
              Closed
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={saved ? `Remove ${name} from favorites` : `Save ${name}`}
          aria-pressed={saved}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void toggleFavorite(id);
          }}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-paper/90 text-ink shadow-card transition-colors hover:bg-chili hover:text-paper"
        >
          <Heart className={cn("h-4 w-4", saved && "fill-chili text-chili")} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/restaurants/${slug}`} className="font-display text-lg font-semibold leading-tight text-ink hover:text-chili">
              {name}
            </Link>
            <p className="mt-0.5 text-sm text-ink-soft">{cuisines.join(" · ")}</p>
          </div>
        </div>

        <Rating value={rating} reviewCount={reviewCount} />

        <div className="flex items-center gap-1 text-xs text-ink-soft">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {city}
            {typeof distanceKm === "number" && distanceKm > 0 ? ` · ${distanceKm.toFixed(1)} km away` : ""}
            {typeof priceForTwo === "number" && priceForTwo > 0 ? ` · ₹${priceForTwo} for two` : " · Price unlisted"}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          {typeof bestPrice === "number" && bestPrice > 0 ? (
            <DealBadge listedPrice={listedPrice} bestPrice={bestPrice} />
          ) : (
            <span className="text-xs font-medium text-ink-soft">
              {listingSource === "google_places" ? "Pricing unlinked" : "Pricing unavailable"}
            </span>
          )}
          <CompareButton restaurantId={id} restaurantName={name} />
        </div>

        {photoAttributions && photoAttributions.length > 0 && (
          <p className="border-t border-line/60 pt-1 text-[10px] text-ink-soft/70">
            Photo: {photoAttributions[0].name}
          </p>
        )}
      </div>
    </article>
  );
}
