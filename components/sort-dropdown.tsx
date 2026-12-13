"use client";

import { ArrowUpDown } from "lucide-react";
import type { SortKey } from "@/types";

interface SortDropdownProps {
  value: SortKey;
  onChange: (value: SortKey) => void;
  hasUserLocation?: boolean;
  isSearching?: boolean;
}

export function SortDropdown({
  value,
  onChange,
  hasUserLocation = false,
  isSearching = false,
}: SortDropdownProps) {
  const sortOptions: { key: SortKey; label: string; disabled?: boolean }[] = [
    { key: "recommended", label: isSearching ? "Relevance" : "Recommended" },
    { key: "lowest-price", label: "Lowest Price" },
    { key: "highest-rated", label: "Highest Rated" },
    { key: "most-popular", label: "Most Reviewed" },
    { key: "best-deal", label: "Best Deal" },
    {
      key: "nearest",
      label: hasUserLocation ? "Distance (Nearest)" : "Distance (Enable GPS)",
      disabled: !hasUserLocation,
    },
  ];

  return (
    <label className="flex items-center gap-2 rounded-full border border-white/10 bg-[#1C1814]/80 px-3.5 py-2 text-sm text-ink backdrop-blur-md hover:border-white/20 transition-colors cursor-pointer">
      <ArrowUpDown className="h-4 w-4 text-chili" />
      <select
        aria-label="Sort restaurants"
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="bg-transparent text-ink pr-1 font-medium focus:outline-none cursor-pointer [&>option]:bg-[#18130E] [&>option]:text-white"
      >
        {sortOptions.map((opt) => (
          <option key={opt.key} value={opt.key} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
