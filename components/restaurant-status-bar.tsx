"use client";

import { RefreshCw } from "lucide-react";
import { DataSourceBadge } from "@/components/data-source-badge";
import type { ListingSource } from "@/types";

interface RestaurantStatusBarProps {
  source: ListingSource;
  city: string;
  hasActiveFiltersOrQuery: boolean;
  onClearAll: () => void;
  apiError: string | null;
  onRetry: () => void;
}

export function RestaurantStatusBar({
  source,
  city,
  hasActiveFiltersOrQuery,
  onClearAll,
  apiError,
  onRetry,
}: RestaurantStatusBarProps) {
  return (
    <>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#16120E]/80 p-3.5 sm:px-4 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300">
          <DataSourceBadge source={source} />
          <span>
            {city === "All Cities"
              ? "MongoDB directory listings across all cities"
              : `MongoDB directory listings in ${city}`}
          </span>
        </div>
        {hasActiveFiltersOrQuery && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-chili hover:underline"
          >
            Clear all filters &amp; search
          </button>
        )}
      </div>

      {apiError && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-chili/30 bg-chili/10 p-3 text-xs text-chili backdrop-blur-md">
          <span>{apiError}</span>
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-1 font-semibold hover:underline"
          >
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}
    </>
  );
}
