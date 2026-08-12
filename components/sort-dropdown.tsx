"use client";

import { ArrowUpDown } from "lucide-react";
import type { SortKey } from "@/types";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "recommended", label: "Recommended" },
  { key: "best-deal", label: "Best Deal" },
  { key: "lowest-price", label: "Lowest Price" },
  { key: "highest-rated", label: "Highest Rated" },
  { key: "nearest", label: "Nearest" },
  { key: "most-popular", label: "Most Popular" },
];

interface SortDropdownProps {
  value: SortKey;
  onChange: (value: SortKey) => void;
}

export function SortDropdown({ value, onChange }: SortDropdownProps) {
  return (
    <label className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-sm text-ink">
      <ArrowUpDown className="h-4 w-4 text-ink-soft" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="bg-transparent pr-1 font-medium focus:outline-none"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
