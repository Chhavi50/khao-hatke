"use client";

import { Scale, Check } from "lucide-react";
import { useCompare } from "@/components/compare-provider";
import { cn } from "@/lib/utils";

interface CompareButtonProps {
  restaurantId: string;
  restaurantName: string;
  size?: "sm" | "md";
  className?: string;
}

export function CompareButton({ restaurantId, restaurantName, size = "sm", className }: CompareButtonProps) {
  const { isSelected, addToCompare, removeFromCompare } = useCompare();
  const selected = isSelected(restaurantId);

  function handleClick(e: React.MouseEvent) {
    // Prevent this from bubbling into a parent <Link> (e.g. inside RestaurantCard).
    e.preventDefault();
    e.stopPropagation();
    if (selected) {
      removeFromCompare(restaurantId);
    } else {
      addToCompare(restaurantId);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={selected}
      aria-label={selected ? `Remove ${restaurantName} from comparison` : `Add ${restaurantName} to comparison`}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 font-semibold transition-colors",
        size === "sm" ? "py-1.5 text-xs" : "py-2 text-sm",
        selected
          ? "border-ink bg-ink text-paper"
          : "border-line text-ink hover:border-ink hover:bg-ink hover:text-paper",
        className
      )}
    >
      {selected ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
      {selected ? "Added" : "Compare"}
    </button>
  );
}
