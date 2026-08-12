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
      className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink lg:hidden"
    >
      <SlidersHorizontal className="h-4 w-4" />
      Filters
      {activeCount > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-chili px-1 text-[11px] font-bold text-paper">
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
        className="absolute inset-0 bg-ink/40"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-line bg-paper p-5 shadow-card animate-fade-up">
        <div className="mb-2 flex items-center justify-between">
          <span className="mx-auto block h-1.5 w-10 rounded-full bg-line" />
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close filters"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-paper-dim text-ink"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="mt-6 w-full rounded-full bg-ink py-3 text-sm font-bold text-paper"
        >
          Show results
        </button>
      </div>
    </div>
  );
}
