import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingProps {
  value: number;
  reviewCount?: number;
  className?: string;
}

export function Rating({ value, reviewCount, className }: RatingProps) {
  const tier = value >= 4.5 ? "bg-curry-500" : value >= 4.0 ? "bg-turmeric-600" : "bg-ink-soft";

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)}>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold text-paper",
          tier
        )}
      >
        {value.toFixed(1)}
        <Star className="h-3 w-3 fill-paper" strokeWidth={0} />
      </span>
      {typeof reviewCount === "number" && (
        <span className="text-ink-soft">{reviewCount.toLocaleString("en-IN")} reviews</span>
      )}
    </span>
  );
}
