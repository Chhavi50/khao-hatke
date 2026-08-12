import Image from "next/image";
import Link from "next/link";
import { MapPin, Heart } from "lucide-react";
import type { Restaurant } from "@/types";
import { Rating } from "@/components/rating";
import { DealBadge } from "@/components/deal-badge";
import { cn } from "@/lib/utils";

interface RestaurantCardProps {
  restaurant: Restaurant;
  className?: string;
}

export function RestaurantCard({ restaurant, className }: RestaurantCardProps) {
  const {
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
  } = restaurant;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white/60 shadow-card transition-transform hover:-translate-y-0.5",
        className
      )}
    >
      <div className="relative h-44 w-full overflow-hidden">
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, 340px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <button
          aria-label={`Save ${name}`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-paper/90 text-ink shadow-card transition-colors hover:bg-chili hover:text-paper"
        >
          <Heart className="h-4 w-4" />
        </button>
        {!openNow && (
          <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-paper">
            Closed now
          </span>
        )}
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
          <MapPin className="h-3.5 w-3.5" />
          {city} · {distanceKm} km away · ₹{priceForTwo} for two
        </div>

        <div className="mt-auto flex items-end justify-between pt-2">
          <DealBadge listedPrice={listedPrice} bestPrice={bestPrice} />
          <Link
            href={`/restaurants/${slug}`}
            className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
          >
            Compare
          </Link>
        </div>
      </div>
    </article>
  );
}
