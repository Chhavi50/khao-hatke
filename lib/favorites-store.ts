import type { Favorite } from "@/types";

/**
 * In-memory favorites store keyed by user id.
 * Swap for Supabase in Phase 6 without changing API handlers.
 */
const favoritesByUser = new Map<string, Map<string, Favorite>>();

function userFavorites(userId: string): Map<string, Favorite> {
  let store = favoritesByUser.get(userId);
  if (!store) {
    store = new Map();
    favoritesByUser.set(userId, store);
  }
  return store;
}

export function listFavorites(userId: string): Favorite[] {
  return [...userFavorites(userId).values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function isFavorited(userId: string, restaurantId: string): boolean {
  return userFavorites(userId).has(restaurantId);
}

export function addFavorite(userId: string, restaurantId: string): Favorite {
  const store = userFavorites(userId);
  const existing = store.get(restaurantId);
  if (existing) return existing;

  const favorite: Favorite = {
    userId,
    restaurantId,
    createdAt: new Date().toISOString(),
  };
  store.set(restaurantId, favorite);
  return favorite;
}

export function removeFavorite(userId: string, restaurantId: string): boolean {
  return userFavorites(userId).delete(restaurantId);
}
