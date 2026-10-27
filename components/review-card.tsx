import { Star } from "lucide-react";
import type { Review } from "@/types";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="glass-card rounded-2xl border border-white/10 bg-[#18130E]/80 p-4 shadow-sm backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-chili/30 to-amber-500/20 border border-white/10 text-xs font-bold text-amber-300">
            {initials(review.author)}
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">{review.author}</p>
            <p className="text-xs text-ink-soft">
              {new Date(review.date).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-xs font-bold text-amber-300">
          {review.rating.toFixed(1)}
          <Star className="h-3 w-3 fill-amber-300" strokeWidth={0} />
        </span>
      </div>
      <p className="mt-3 text-sm text-ink-soft leading-relaxed">{review.text}</p>
    </div>
  );
}
