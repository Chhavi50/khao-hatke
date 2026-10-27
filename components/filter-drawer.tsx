"use client";

import { X, SlidersHorizontal } from "lucide-react";
import { useEffect } from "react";

interface FilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount: number;
  children: React.ReactNode;
}

export function FilterDrawerTrigger({
  activeCount,
  onClick,
}: {
  activeCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 rounded-full border border-white/10 bg-[#1C1814]/80 px-4 py-2 text-sm font-semibold text-ink backdrop-blur-md hover:bg-white/10 transition-colors lg:hidden"
    >
      <SlidersHorizontal className="h-4 w-4 text-chili" />
      <span>Filters</span>
      {activeCount > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-chili px-1.5 text-[11px] font-bold text-white shadow-glow-orange">
          {activeCount}
        </span>
      )}
    </button>
  );
}

export function FilterDrawer({ open, onOpenChange, children }: FilterDrawerProps) {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#14100D]/95 p-6 shadow-2xl backdrop-blur-2xl animate-fade-up">
        <div className="mb-3 flex items-center justify-center">
          <span className="block h-1.5 w-12 rounded-full bg-white/20" />
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close filters"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-ink hover:bg-white/20 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="orange-glow-btn mt-6 w-full rounded-full py-3.5 text-sm font-bold text-white shadow-glow-orange"
        >
          Show Results
        </button>
      </div>
    </div>
  );
}
