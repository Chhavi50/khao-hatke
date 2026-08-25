"use client";

import { useRouter } from "next/navigation";
import { Heart, Share2, Navigation, Scale } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCompare } from "@/components/compare-provider";
import { useFavorites } from "@/components/favorites-provider";

export function RestaurantActions({
  restaurantId,
  name,
  address,
}: {
  restaurantId: string;
  name: string;
  address: string;
}) {
  const router = useRouter();
  const { addToCompare } = useCompare();
  const { isFavorited, toggleFavorite } = useFavorites();
  const saved = isFavorited(restaurantId);

  async function handleShare() {
    const shareData = { title: name, text: `Check out ${name} on Khao Hatke`, url: typeof window !== "undefined" ? window.location.href : "" };
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // user cancelled — no-op
      }
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareData.url);
    }
  }

  function handleDirections() {
    const query = encodeURIComponent(address);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, "_blank", "noopener,noreferrer");
  }

  function handleComparePrices() {
    addToCompare(restaurantId);
    router.push("/compare");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => void toggleFavorite(restaurantId)}
        className={cn(
          "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
          saved ? "border-chili bg-chili text-paper" : "border-line text-ink hover:border-ink"
        )}
      >
        <Heart className={cn("h-4 w-4", saved && "fill-paper")} />
        {saved ? "Saved" : "Save"}
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-ink"
      >
        <Share2 className="h-4 w-4" />
        Share
      </button>
      <button
        type="button"
        onClick={handleDirections}
        className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-ink"
      >
        <Navigation className="h-4 w-4" />
        Directions
      </button>
      <button
        type="button"
        onClick={handleComparePrices}
        className="flex items-center gap-2 rounded-full bg-chili px-4 py-2 text-sm font-semibold text-paper hover:bg-chili-600"
      >
        <Scale className="h-4 w-4" />
        Compare prices
      </button>
    </div>
  );
}
