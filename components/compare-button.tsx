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
        "flex items-center gap-1.5 rounded-full px-3.5 font-bold transition-all duration-200 active:scale-95",
        size === "sm" ? "py-1.5 text-xs" : "py-2 text-sm",
        selected
          ? "orange-glow-btn text-white"
          : "border border-white/10 bg-white/[0.05] text-stone-300 hover:border-orange-500/40 hover:bg-orange-500/15 hover:text-orange-400",
        className
      )}
    >
      {selected ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : <Scale className="h-3.5 w-3.5" />}
      <span>{selected ? "Added" : "Compare"}</span>
    </button>
  );
}
