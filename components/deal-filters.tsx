"use client";

import { DEAL_CATEGORIES } from "@/services/deals";
import type { DealCategoryKey } from "@/types";
import { cn } from "@/lib/utils";

interface DealFiltersProps {
  active: DealCategoryKey;
  onChange: (key: DealCategoryKey) => void;
}

export function DealFilters({ active, onChange }: DealFiltersProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {DEAL_CATEGORIES.map((cat) => (
        <button
          key={cat.key}
          type="button"
          onClick={() => onChange(cat.key)}
          aria-pressed={active === cat.key}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            active === cat.key
              ? "border-chili bg-chili/25 text-white shadow-glow-orange font-bold"
              : "border-white/10 bg-white/5 text-ink-soft hover:border-white/20 hover:text-ink hover:bg-white/10"
          )}
        >
          <span aria-hidden="true">{cat.emoji}</span>
          {cat.label}
        </button>
      ))}
    </div>
  );
}
