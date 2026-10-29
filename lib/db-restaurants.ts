import { restaurants as demoRestaurants } from "@/data/restaurants";
import type { Restaurant } from "@/types";

export interface RestaurantQueryOptions {
  query?: string;
  city?: string;
  category?: string;
  limit?: number;
}

interface RestaurantStoreGlobal {
  _adminRestaurants?: Restaurant[];
}

const storeGlobal = global as typeof globalThis & RestaurantStoreGlobal;

function getStore(): Restaurant[] {
  if (!storeGlobal._adminRestaurants) {
    storeGlobal._adminRestaurants = demoRestaurants.map((r) => ({
      ...r,
      published: r.published ?? true,
      active: r.active ?? true,
    }));
  }
  return storeGlobal._adminRestaurants;
}

export async function findPublishedRestaurants(
  options: RestaurantQueryOptions = {}
): Promise<Restaurant[]> {
  const { query = "", city = "", category, limit = 50 } = options;
  const store = getStore();

  let results = store.filter((r) => (r.published ?? true) && (r.active ?? true));

  if (city && city.toLowerCase() !== "all") {
    results = results.filter((r) => r.city.toLowerCase() === city.toLowerCase());
  }

  if (category) {
    const catLower = category.toLowerCase();
    results = results.filter(
      (r) =>
        r.category.toLowerCase() === catLower ||
        r.cuisines.some((c) => c.toLowerCase() === catLower)
    );
  }

  if (query.trim()) {
    const q = query.trim().toLowerCase();
    results = results.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.address && r.address.toLowerCase().includes(q)) ||
        (r.locality && r.locality.toLowerCase().includes(q)) ||
        r.category.toLowerCase().includes(q) ||
        r.cuisines.some((c) => c.toLowerCase().includes(q))
    );
  }

  return results.slice(0, limit);
}

export async function findPublishedRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (!idOrSlug) return null;
  const store = getStore();
  const match = store.find(
    (r) =>
      (r.id === idOrSlug || r.slug === idOrSlug) &&
      (r.published ?? true) &&
      (r.active ?? true)
  );
  return match ?? null;
}

export async function findPublishedRestaurantsByIds(
  ids: string[]
): Promise<Restaurant[]> {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const store = getStore();
  const idSet = new Set(ids);
  return store.filter(
    (r) =>
      (idSet.has(r.id) || idSet.has(r.slug)) &&
      (r.published ?? true) &&
      (r.active ?? true)
  );
}

export async function getAllAdminRestaurants(): Promise<Restaurant[]> {
  return [...getStore()];
}

export async function findAdminRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  const store = getStore();
  const match = store.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  return match ?? null;
}

export async function createAdminRestaurant(
  restaurant: Restaurant
): Promise<Restaurant> {
  const store = getStore();
  store.unshift(restaurant);
  return restaurant;
}

export async function updateAdminRestaurant(
  idOrSlug: string,
  updates: Partial<Restaurant>
): Promise<Restaurant | null> {
  const store = getStore();
  const idx = store.findIndex((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (idx === -1) return null;

  store[idx] = {
    ...store[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  return store[idx];
}

export async function deleteAdminRestaurant(idOrSlug: string): Promise<boolean> {
  const store = getStore();
  const idx = store.findIndex((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (idx === -1) return false;
  store.splice(idx, 1);
  return true;
}
