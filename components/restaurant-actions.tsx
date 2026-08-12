"use client";

import { useState } from "react";
import { Heart, Share2, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

export function RestaurantActions({ name, address }: { name: string; address: string }) {
  const [saved, setSaved] = useState(false);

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

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => setSaved((s) => !s)}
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
    </div>
  );
}
