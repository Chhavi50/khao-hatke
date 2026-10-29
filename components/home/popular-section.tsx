import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RestaurantCard } from "@/components/restaurant-card";
import type { Restaurant } from "@/types";

interface PopularSectionProps {
  restaurants: Restaurant[];
}

export function PopularSection({ restaurants }: PopularSectionProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🔥</span>
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Popular Now</h2>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            Most reviewed and frequented spots in the Tricity and Delhi.
          </p>
        </div>

        <Link
          href="/restaurants"
          className="hidden sm:flex items-center gap-1 text-sm font-semibold text-chili hover:text-orange-400 transition-colors"
        >
          <span>View All</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {restaurants.map((restaurant) => (
          <RestaurantCard key={restaurant.id} restaurant={restaurant} />
        ))}
      </div>
    </section>
  );
}

