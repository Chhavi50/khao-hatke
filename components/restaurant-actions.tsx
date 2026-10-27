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
  const { addToCompare, isSelected } = useCompare();
  const { isFavorited, toggleFavorite } = useFavorites();
  const saved = isFavorited(restaurantId);
  const comparing = isSelected(restaurantId);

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
    if (!comparing) {
      addToCompare(restaurantId);
    }
    router.push("/compare");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => void toggleFavorite(restaurantId)}
        className={cn(
          "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200",
          saved
            ? "border-rose-500 bg-rose-500/20 text-rose-300 shadow-glow-orange"
            : "border-white/10 bg-white/5 text-ink hover:border-white/20 hover:bg-white/10 hover:text-white"
        )}
      >
        <Heart className={cn("h-4 w-4", saved ? "fill-rose-400 text-rose-400" : "text-ink-soft")} />
        <span>{saved ? "Saved" : "Save"}</span>
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-ink hover:border-white/20 hover:bg-white/10 hover:text-white transition-all"
      >
        <Share2 className="h-4 w-4 text-ink-soft" />
        <span>Share</span>
      </button>
      <button
        type="button"
        onClick={handleDirections}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-ink hover:border-white/20 hover:bg-white/10 hover:text-white transition-all"
      >
        <Navigation className="h-4 w-4 text-chili" />
        <span>Directions</span>
      </button>
      <button
        type="button"
        onClick={handleComparePrices}
        className={cn(
          "flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition-all shadow-glow-orange",
          comparing
            ? "border border-curry/50 bg-curry/20 text-curry"
            : "orange-glow-btn text-white"
        )}
      >
        <Scale className="h-4 w-4" />
        <span>{comparing ? "In Compare (View)" : "Compare Prices"}</span>
      </button>
    </div>
  );
}
