import { getRestaurantById } from "@/lib/data";
import { findPublishedRestaurantByIdOrSlug } from "@/lib/db-restaurants";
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

export async function listUserFavorites(userId: string): Promise<FavoritesListResponse> {
  const favorites = await storeListFavorites(userId);
  return {
    favorites,
    restaurantIds: favorites.map((f) => f.restaurantId),
  };
}

export async function addUserFavorite(userId: string, restaurantId: string): Promise<Favorite> {
  assertValidRestaurantId(restaurantId);
  await assertRestaurantExists(restaurantId);

  if (await storeIsFavorited(userId, restaurantId)) {
    throw new FavoritesError("Restaurant is already in favorites", 409, "DUPLICATE_FAVORITE");
  }

  return storeAddFavorite(userId, restaurantId);
}

export async function removeUserFavorite(userId: string, restaurantId: string): Promise<void> {
  assertValidRestaurantId(restaurantId);

  const removed = await storeRemoveFavorite(userId, restaurantId);
  if (!removed) {
    throw new FavoritesError("Favorite not found", 404, "FAVORITE_NOT_FOUND");
  }
}

function assertValidRestaurantId(restaurantId: string): void {
  if (!restaurantId || typeof restaurantId !== "string" || !restaurantId.trim()) {
    throw new FavoritesError("Invalid restaurant id", 400, "INVALID_RESTAURANT_ID");
  }
}

async function assertRestaurantExists(restaurantId: string): Promise<void> {
  if (getRestaurantById(restaurantId)) return;
  const dbMatch = await findPublishedRestaurantByIdOrSlug(restaurantId);
  if (!dbMatch) {
    throw new FavoritesError("Restaurant not found", 404, "RESTAURANT_NOT_FOUND");
  }
}
