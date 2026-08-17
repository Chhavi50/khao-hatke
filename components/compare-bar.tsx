"use client";

import Link from "next/link";
import Image from "next/image";
import { X } from "lucide-react";
import { useCompare } from "@/components/compare-provider";
import { getRestaurantsForComparison } from "@/lib/data";

export function CompareBar() {
  const { selectedIds, removeFromCompare, clearCompare, limitMessage } = useCompare();
  const selected = getRestaurantsForComparison(selectedIds);

  if (selected.length === 0 && !limitMessage) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-4">
      <div className="flex w-full max-w-2xl flex-col gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-card backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        {limitMessage ? (
          <p className="text-center text-sm font-medium text-chili sm:text-left">{limitMessage}</p>
        ) : (
          <>
            <div className="flex items-center gap-3 overflow-x-auto">
              <span className="shrink-0 text-sm font-semibold text-ink">
                {selected.length} {selected.length === 1 ? "restaurant" : "restaurants"} selected
              </span>
              <div className="flex gap-2">
                {selected.map((r) => (
                  <div
                    key={r.id}
                    className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper py-1 pl-1 pr-2"
                  >
                    <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full">
                      <Image src={r.image} alt="" fill sizes="24px" className="object-cover" />
                    </div>
                    <span className="max-w-[90px] truncate text-xs font-medium text-ink">{r.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(r.id)}
                      aria-label={`Remove ${r.name} from comparison`}
                      className="text-ink-soft hover:text-chili"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-full px-3 py-2 text-xs font-semibold text-ink-soft hover:text-ink"
              >
                Clear
              </button>
              <Link
                href="/compare"
                className="rounded-full bg-chili px-4 py-2 text-xs font-bold text-paper hover:bg-chili-600"
              >
                Compare Now
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
