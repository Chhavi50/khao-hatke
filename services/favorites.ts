import { getRestaurantById } from "@/lib/data";
import {
  addFavorite as storeAddFavorite,
  isFavorited as storeIsFavorited,
  listFavorites as storeListFavorites,
  removeFavorite as storeRemoveFavorite,
} from "@/lib/favorites-store";
import type { Favorite, FavoritesListResponse } from "@/types";

export class FavoritesError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string
  ) {
    super(message);
    this.name = "FavoritesError";
  }
}

export function listUserFavorites(userId: string): FavoritesListResponse {
  const favorites = storeListFavorites(userId);
  return {
    favorites,
    restaurantIds: favorites.map((f) => f.restaurantId),
  };
}

export function addUserFavorite(userId: string, restaurantId: string): Favorite {
  assertValidRestaurantId(restaurantId);
  assertRestaurantExists(restaurantId);

  if (storeIsFavorited(userId, restaurantId)) {
    throw new FavoritesError("Restaurant is already in favorites", 409, "DUPLICATE_FAVORITE");
  }

  return storeAddFavorite(userId, restaurantId);
}

export function removeUserFavorite(userId: string, restaurantId: string): void {
  assertValidRestaurantId(restaurantId);

  const removed = storeRemoveFavorite(userId, restaurantId);
  if (!removed) {
    throw new FavoritesError("Favorite not found", 404, "FAVORITE_NOT_FOUND");
  }
}

function assertValidRestaurantId(restaurantId: string): void {
  if (!restaurantId || typeof restaurantId !== "string" || !restaurantId.trim()) {
    throw new FavoritesError("Invalid restaurant id", 400, "INVALID_RESTAURANT_ID");
  }
}

function assertRestaurantExists(restaurantId: string): void {
  if (!getRestaurantById(restaurantId)) {
    throw new FavoritesError("Restaurant not found", 404, "RESTAURANT_NOT_FOUND");
  }
}
