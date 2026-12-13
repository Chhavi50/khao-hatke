import Image from "next/image";
import Link from "next/link";
import { Award, X } from "lucide-react";
import type { Restaurant } from "@/types";
import { Rating } from "@/components/rating";
import { priceTier } from "@/lib/utils";

interface ComparisonRestaurantHeaderProps {
  restaurant: Restaurant;
  onRemove: () => void;
  isBestMatch?: boolean;
}

export function ComparisonRestaurantHeader({
  restaurant,
  onRemove,
  isBestMatch = false,
}: ComparisonRestaurantHeaderProps) {
  const distanceLabel =
    typeof restaurant.distanceKm === "number" && Number.isFinite(restaurant.distanceKm)
      ? `${restaurant.distanceKm.toFixed(1)} km`
      : "Distance N/A";

  return (
    <div className="flex w-44 flex-col items-start gap-2">
      <div className="relative h-24 w-full overflow-hidden rounded-2xl border border-white/10 shadow-sm">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          sizes="176px"
          className="object-cover"
        />
        <div className="absolute left-1.5 top-1.5 flex items-center gap-1">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold backdrop-blur-md ${
              restaurant.openNow
                ? "border border-curry/40 bg-black/70 text-curry"
                : "border border-white/15 bg-black/70 text-ink-soft"
            }`}
          >
            {restaurant.openNow ? "Open" : "Closed"}
          </span>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${restaurant.name} from comparison`}
          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-chili shadow-sm"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {isBestMatch && (
        <span className="inline-flex items-center gap-1 rounded-full border border-curry/40 bg-curry/15 px-2 py-0.5 text-[10px] font-bold text-curry">
          <Award className="h-3 w-3" />
          <span>Top Pick</span>
        </span>
      )}

      <Link
        href={`/restaurants/${restaurant.slug || restaurant.id}`}
        className="font-display text-sm font-bold leading-tight text-ink transition-colors hover:text-chili"
      >
        {restaurant.name}
      </Link>
      <Rating value={restaurant.rating} />
      <p className="text-xs text-ink-soft">{restaurant.cuisines.join(" · ")}</p>
      <p className="text-xs text-ink-soft">
        {priceTier(restaurant.priceForTwo)} · {distanceLabel}
      </p>
      <Link
        href={`/restaurants/${restaurant.slug || restaurant.id}`}
        className="text-[11px] font-semibold text-chili hover:underline"
      >
        View menu &amp; deals →
      </Link>
    </div>
  );
}
