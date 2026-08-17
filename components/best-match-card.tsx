import Image from "next/image";
import Link from "next/link";
import type { BestMatchResult } from "@/services/compare";

export function BestMatchCard({ match }: { match: BestMatchResult }) {
  const { restaurant, reason } = match;

  return (
    <div className="ticket-stub flex flex-col gap-4 border border-line bg-turmeric-50 p-4 sm:flex-row sm:items-center">
      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl">
        <Image src={restaurant.image} alt={restaurant.name} fill sizes="112px" className="object-cover" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-turmeric-700">🏆 Khao Hatke Pick</p>
        <Link
          href={`/restaurants/${restaurant.slug}`}
          className="font-display text-lg font-bold text-ink hover:text-chili"
        >
          {restaurant.name}
        </Link>
        <p className="mt-0.5 text-sm text-ink-soft">{reason}</p>
      </div>
    </div>
  );
}
