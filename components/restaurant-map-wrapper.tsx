"use client";

import dynamic from "next/dynamic";
import { Loader2, MapPin } from "lucide-react";
import type { Restaurant } from "@/types";

interface RestaurantMapWrapperProps {
  restaurants: Restaurant[];
  activeRestaurantId?: string | null;
  onSelectRestaurant?: (id: string) => void;
  userLocation?: { lat: number; lng: number } | null;
  cityCenter?: { lat: number; lng: number };
  className?: string;
}

const DynamicRestaurantMap = dynamic(
  () => import("@/components/restaurant-map").then((mod) => mod.RestaurantMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] w-full flex-col items-center justify-center rounded-2xl border border-line bg-paper-dim/60 p-8 text-center">
        <div className="relative mb-3 flex items-center justify-center">
          <MapPin className="h-8 w-8 text-curry-500 animate-bounce" />
          <Loader2 className="absolute -bottom-1 -right-1 h-4 w-4 animate-spin text-ink-soft" />
        </div>
        <p className="text-sm font-semibold text-ink">Loading interactive map...</p>
        <p className="mt-1 text-xs text-ink-soft">Fetching OpenStreetMap coordinates &amp; venue locations</p>
      </div>
    ),
  }
);

export function RestaurantMapWrapper(props: RestaurantMapWrapperProps) {
  return <DynamicRestaurantMap {...props} />;
}
