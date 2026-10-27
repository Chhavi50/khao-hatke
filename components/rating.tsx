import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingProps {
  value: number;
  reviewCount?: number;
  className?: string;
}

export function Rating({ value, reviewCount, className }: RatingProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs", className)}>
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-400 backdrop-blur-sm">
        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
        <span>{value.toFixed(1)}</span>
      </span>
      {typeof reviewCount === "number" && (
        <span className="text-stone-400 font-medium">({reviewCount.toLocaleString("en-IN")})</span>
      )}
    </span>
  );
}
