import { restaurants as demoRestaurants } from "@/data/restaurants";
import { getPublishedRestaurants } from "@/lib/db/restaurants";
import { isMongoConfigured } from "@/lib/mongodb";
import type { Restaurant } from "@/types";

export const revalidate = 60;

import {
  HeroSection,
  CategoriesSection,
  FeaturedBanner,
  PopularSection,
  PriceTransparencySection,
  DealsSection,
  CuratedVibesSection,
  HowItWorksSection,
} from "@/components/home";

/**
 * Calculates net savings for a restaurant (delivery price - in-store price).
 * Returns 0 if pricing data is incomplete or delivery price isn't higher.
 */
function getSavings(restaurant: Restaurant): number {
  if (restaurant.listedPrice && restaurant.bestPrice && restaurant.listedPrice > restaurant.bestPrice) {
    return restaurant.listedPrice - restaurant.bestPrice;
  }
  return 0;
}

export default async function HomePage() {
  // 1. Fetch live published restaurants from database (demo fallback only in dev / unconfigured)
  const dbRestaurants = await getPublishedRestaurants();
  const allowDemoFallback = !isMongoConfigured() || process.env.NODE_ENV !== "production";
  const restaurants = dbRestaurants.length > 0 || !allowDemoFallback ? dbRestaurants : demoRestaurants;

  // 2. Sort restaurants by highest savings first for the deals section
  const deals = [...restaurants].sort((a, b) => getSavings(b) - getSavings(a));

  // 3. Sort restaurants by review count for the popular spots section
  const popular = [...restaurants].sort((a, b) => b.reviewCount - a.reviewCount);

  // 4. Select a featured restaurant for hero and promotional showcase
  const featuredRestaurant = restaurants.find((r) => r.id === "r3") || restaurants[0];

  return (
    <div className="relative pb-24 md:pb-16 overflow-hidden">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-chili/15 blur-[140px]" />
      <div className="pointer-events-none absolute top-96 right-0 -z-10 h-[400px] w-[500px] rounded-full bg-turmeric/10 blur-[130px]" />

      {/* 1. Hero Section with Live Price Comparison Mockup */}
      <HeroSection featuredRestaurant={featuredRestaurant} />

      {/* 2. Categories Horizontal Carousel */}
      <CategoriesSection />

      {/* 3. Featured Promotional Value Pick */}
      <FeaturedBanner restaurant={featuredRestaurant} />

      {/* 4. Popular Now Restaurants */}
      <PopularSection restaurants={popular.slice(0, 3)} />

      {/* 5. Real Price Transparency Breakdown */}
      <PriceTransparencySection />

      {/* 6. Highest Savings Deals */}
      <DealsSection restaurants={deals.slice(0, 3)} />

      {/* 7. Curated Mood & Vibe Spots */}
      <CuratedVibesSection />

      {/* 8. How Khao Hatke Works */}
      <HowItWorksSection />
    </div>
  );
}
