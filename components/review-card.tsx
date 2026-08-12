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
    <div className="rounded-2xl border border-line bg-white/50 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-turmeric-100 text-xs font-bold text-turmeric-700">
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
        <span className="flex items-center gap-1 rounded-md bg-curry-50 px-1.5 py-0.5 text-xs font-bold text-curry-600">
          {review.rating.toFixed(1)}
          <Star className="h-3 w-3 fill-curry-600" strokeWidth={0} />
        </span>
      </div>
      <p className="mt-3 text-sm text-ink-soft">{review.text}</p>
    </div>
  );
}
