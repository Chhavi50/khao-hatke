import {
  restaurants,
  menuItems,
  reviews,
  priceRowsByRestaurant,
  dishPriceComparisonsByRestaurant,
} from "@/data/restaurants";
import { deals } from "@/data/deals";
import type {
  Deal,
  DealCategoryKey,
  MenuItem,
  PriceRow,
  Restaurant,
  Review,
  DishPriceComparison,
} from "@/types";
import {
  filterDealsByCategory,
  searchDeals,
  sortByValueScore,
  sortBySavings,
  sortByExpiry,
} from "@/services/deals";

/**
 * Thin data-access layer. Every read goes through a function here rather
 * than importing the raw mock arrays directly, so swapping this for
 * Supabase queries later only touches this file.
 */

export function getRestaurants(): Restaurant[] {
  return restaurants;
}

export function getRestaurantById(id: string): Restaurant | undefined {
  return restaurants.find((r) => r.id === id || r.slug === id);
}

export function getMenuItems(restaurantId: string): MenuItem[] {
  return menuItems.filter((m) => m.restaurantId === restaurantId);
}

export function getPopularDishes(restaurantId: string): MenuItem[] {
  const items = getMenuItems(restaurantId);
  const popular = items.filter((m) => m.popular);
  return popular.length > 0 ? popular : items.slice(0, 3);
}

export function getReviews(restaurantId: string): Review[] {
  return reviews
    .filter((r) => r.restaurantId === restaurantId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getPriceRows(restaurantId: string): PriceRow[] {
  return priceRowsByRestaurant[restaurantId] ?? [];
}

export function getDishPriceComparisons(restaurantId: string): DishPriceComparison[] {
  return dishPriceComparisonsByRestaurant[restaurantId] ?? [];
}

export function getSimilarRestaurants(restaurantId: string, limit = 4): Restaurant[] {
  const current = getRestaurantById(restaurantId);
  if (!current) return [];

  return restaurants
    .filter((r) => r.id !== current.id)
    .map((r) => {
      let score = 0;
      if (r.category === current.category) score += 2;
      if (
        r.priceForTwo !== null &&
        current.priceForTwo !== null &&
        Math.abs(r.priceForTwo - current.priceForTwo) < 300
      ) {
        score += 1;
      }
      return { restaurant: r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.restaurant);
}

export function getRestaurantsForComparison(ids: string[]): Restaurant[] {
  return ids
    .map((id) => getRestaurantById(id))
    .filter((r): r is Restaurant => r !== undefined);
}

export function getRestaurantsByIds(ids: string[]): Restaurant[] {
  const seen = new Set<string>();
  const results: Restaurant[] = [];

  for (const id of ids) {
    const restaurant = getRestaurantById(id);
    if (restaurant && !seen.has(restaurant.id)) {
      seen.add(restaurant.id);
      results.push(restaurant);
    }
  }

  return results;
}

function restaurantsById(): Map<string, Restaurant> {
  return new Map(restaurants.map((r) => [r.id, r]));
}

export function getDeals(): Deal[] {
  return deals;
}

export function getDealsByCategory(category: DealCategoryKey, query = ""): Deal[] {
  const byId = restaurantsById();
  const searched = searchDeals(deals, byId, query);
  return filterDealsByCategory(searched, byId, category);
}

export function getBestValueDeals(limit = 3): Deal[] {
  return sortByValueScore(deals, restaurantsById()).slice(0, limit);
}

export function getBiggestSavingsDeals(limit = 3): Deal[] {
  return sortBySavings(deals).slice(0, limit);
}

export function getExpiringDeals(limit = 3): Deal[] {
  return sortByExpiry(deals).slice(0, limit);
}

export function getDealRestaurant(deal: Deal): Restaurant | undefined {
  return getRestaurantById(deal.restaurantId);
}
