import { restaurants, menuItems, reviews, priceRowsByRestaurant } from "@/data/restaurants";
import type { MenuItem, PriceRow, Restaurant, Review } from "@/types";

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

export function getSimilarRestaurants(restaurantId: string, limit = 4): Restaurant[] {
  const current = getRestaurantById(restaurantId);
  if (!current) return [];

  return restaurants
    .filter((r) => r.id !== current.id)
    .map((r) => {
      let score = 0;
      if (r.category === current.category) score += 2;
      if (r.cuisines.some((c) => current.cuisines.includes(c))) score += 2;
      if (Math.abs(r.priceForTwo - current.priceForTwo) < 300) score += 1;
      return { restaurant: r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.restaurant);
}
