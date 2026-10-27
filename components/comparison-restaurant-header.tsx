import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type { Restaurant } from "@/types";
import { Rating } from "@/components/rating";
import { priceTier } from "@/lib/utils";

interface ComparisonRestaurantHeaderProps {
  restaurant: Restaurant;
  onRemove: () => void;
}

export function ComparisonRestaurantHeader({ restaurant, onRemove }: ComparisonRestaurantHeaderProps) {
  return (
    <div className="flex w-44 flex-col items-start gap-2">
      <div className="relative h-24 w-full overflow-hidden rounded-2xl border border-white/10 shadow-sm">
        <Image src={restaurant.image} alt={restaurant.name} fill sizes="176px" className="object-cover" />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${restaurant.name} from comparison`}
          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-chili transition-colors shadow-sm"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <Link
        href={`/restaurants/${restaurant.slug}`}
        className="font-display text-sm font-bold leading-tight text-ink hover:text-chili transition-colors"
      >
        {restaurant.name}
      </Link>
      <Rating value={restaurant.rating} />
      <p className="text-xs text-ink-soft">{restaurant.cuisines.join(" · ")}</p>
      <p className="text-xs text-ink-soft">
        {priceTier(restaurant.priceForTwo)} · {restaurant.distanceKm} km
      </p>
    </div>
  );
}
