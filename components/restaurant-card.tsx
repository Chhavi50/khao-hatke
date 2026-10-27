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
        "group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-[#16120E]/75 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:bg-[#1C1713] hover:shadow-[0_16px_40px_rgba(0,0,0,0.6),0_0_25px_rgba(249,115,22,0.18)]",
        className
      )}
    >
      <div className="relative h-48 w-full overflow-hidden bg-stone-900">
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, 340px"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {/* Subtle dark gradient overlay on image */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#16120E] via-transparent to-black/30" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 z-10">
          <DataSourceBadge source={listingSource} compact />
          {!openNow && (
            <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold text-stone-300 border border-white/10 backdrop-blur-md">
              Closed
            </span>
          )}
        </div>

        {/* Floating Favorite Heart Button with Glass Backdrop */}
        <button
          type="button"
          aria-label={saved ? `Remove ${name} from favorites` : `Save ${name}`}
          aria-pressed={saved}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void toggleFavorite(id);
          }}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-orange-500/50 hover:bg-black/70 active:scale-95"
        >
          <Heart className={cn("h-4 w-4 transition-colors", saved ? "fill-orange-500 text-orange-500" : "text-stone-300")} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/restaurants/${slug || id}`}
              className="font-display text-lg font-bold leading-tight text-white transition-colors hover:text-orange-400"
            >
              {name}
            </Link>
            <p className="mt-1 text-xs font-medium text-stone-400">{cuisines.join(" · ")}</p>
          </div>
        </div>

        <Rating value={rating} reviewCount={reviewCount} />

        <div className="flex items-center gap-1.5 text-xs text-stone-400">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-500/80" />
          <span className="truncate">
            {city}
            {typeof distanceKm === "number" && distanceKm > 0 ? ` · ${distanceKm.toFixed(1)} km away` : ""}
            {typeof priceForTwo === "number" && priceForTwo > 0 ? ` · ₹${priceForTwo} for two` : " · Price unlisted"}
          </span>
        </div>

        {restaurant.offer && (
          <div className="flex items-center gap-1.5 rounded-xl border border-orange-500/20 bg-orange-500/10 px-2.5 py-1 text-[11px] font-semibold text-orange-300">
            <span className="text-xs">🏷️</span>
            <span className="truncate">{restaurant.offer}</span>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-2 border-t border-white/[0.06]">
          {typeof bestPrice === "number" && bestPrice > 0 ? (
            <DealBadge listedPrice={listedPrice} bestPrice={bestPrice} />
          ) : (
            <span className="text-xs font-medium text-stone-500">
              {listingSource === "google_places" ? "Pricing unlinked" : "Pricing unavailable"}
            </span>
          )}
          <CompareButton restaurantId={id} restaurantName={name} />
        </div>

        {photoAttributions && photoAttributions.length > 0 && (
          <p className="border-t border-white/[0.04] pt-1 text-[10px] text-stone-500">
            Photo: {photoAttributions[0].name}
          </p>
        )}
      </div>
    </article>
  );
}
