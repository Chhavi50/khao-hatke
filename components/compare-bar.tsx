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
    <div className="fixed inset-x-0 bottom-20 md:bottom-6 z-30 flex justify-center px-4">
      <div className="flex w-full max-w-2xl flex-col gap-3 rounded-3xl border border-white/10 bg-[#14100D]/95 p-3.5 shadow-2xl backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
        {limitMessage ? (
          <p className="text-center text-sm font-medium text-orange-400 sm:text-left">{limitMessage}</p>
        ) : (
          <>
            <div className="flex items-center gap-3 overflow-x-auto">
              <span className="shrink-0 text-xs sm:text-sm font-bold text-white">
                {selected.length} {selected.length === 1 ? "place" : "places"} queued
              </span>
              <div className="flex gap-2">
                {selected.map((r) => (
                  <div
                    key={r.id}
                    className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] py-1 pl-1 pr-2.5 backdrop-blur-sm"
                  >
                    <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-white/20">
                      <Image src={r.image} alt="" fill sizes="24px" className="object-cover" />
                    </div>
                    <span className="max-w-[90px] truncate text-xs font-medium text-stone-200">{r.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(r.id)}
                      aria-label={`Remove ${r.name} from comparison`}
                      className="text-stone-400 transition-colors hover:text-orange-400"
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
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-stone-400 transition-colors hover:text-white"
              >
                Clear
              </button>
              <Link
                href="/compare"
                className="orange-glow-btn rounded-full px-5 py-2 text-xs font-bold text-white transition-all hover:scale-105 active:scale-95"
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
