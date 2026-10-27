import Image from "next/image";
import Link from "next/link";
import type { BestMatchResult } from "@/services/compare";

export function BestMatchCard({ match }: { match: BestMatchResult }) {
  const { restaurant, reason } = match;

  return (
    <div className="glass-card flex flex-col gap-4 rounded-3xl border border-curry/40 bg-[#1A1813]/90 p-5 shadow-glow-orange backdrop-blur-md sm:flex-row sm:items-center">
      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/10">
        <Image src={restaurant.image} alt={restaurant.name} fill sizes="112px" className="object-cover" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-curry">🏆 Khao Hatke Top Pick</p>
        <Link
          href={`/restaurants/${restaurant.slug}`}
          className="font-display text-lg font-bold text-ink hover:text-chili transition-colors"
        >
          {restaurant.name}
        </Link>
        <p className="mt-0.5 text-xs sm:text-sm text-ink-soft leading-relaxed">{reason}</p>
      </div>
    </div>
  );
}
