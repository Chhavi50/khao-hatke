"use client";

import type { RestaurantFilters } from "@/types";
import { emptyFilters } from "@/types";
import { getActiveFilterChips, removeFilterChip } from "@/services/restaurant-search";

interface FilterChipsProps {
  filters: RestaurantFilters;
  onChange: (filters: RestaurantFilters) => void;
}

export function FilterChips({ filters, onChange }: FilterChipsProps) {
  const chips = getActiveFilterChips(filters);
  if (chips.length === 0) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={() => onChange(removeFilterChip(filters, chip.id))}
          className="inline-flex items-center gap-1.5 rounded-full border border-chili/30 bg-chili/10 px-3 py-1.5 text-xs font-semibold text-white shadow-glow-orange hover:bg-chili/20 transition-all"
          aria-label={`Remove ${chip.label} filter`}
        >
          {chip.label}
          <span aria-hidden="true" className="text-chili font-bold">
            ✕
          </span>
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(emptyFilters)}
        className="text-xs font-semibold text-chili hover:underline"
      >
        Clear All
      </button>
    </div>
  );
}
