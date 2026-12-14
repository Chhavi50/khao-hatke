import { getRestaurantById } from "@/lib/data";
import { findPublishedRestaurantByIdOrSlug } from "@/lib/db-restaurants";
import {
  getFavoritesCollection,
  isMongoConfigured,
  MONGODB_COLLECTION_TIMEOUT_MS,
  withTimeout,
} from "@/lib/mongodb";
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
  if (isMongoConfigured()) {
    const col = await withTimeout(getFavoritesCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const docs = await col.find({ userId }).sort({ createdAt: -1 }).toArray();
    const favorites: Favorite[] = docs.map((d) => ({
      userId: d.userId,
      restaurantId: d.restaurantId,
      createdAt: d.createdAt,
    }));
    return {
      favorites,
      restaurantIds: favorites.map((f) => f.restaurantId),
    };
  }

  const favorites = storeListFavorites(userId);
  return {
    favorites,
    restaurantIds: favorites.map((f) => f.restaurantId),
  };
}

export async function addUserFavorite(userId: string, restaurantId: string): Promise<Favorite> {
  assertValidRestaurantId(restaurantId);
  await assertRestaurantExists(restaurantId);

  if (isMongoConfigured()) {
    const col = await withTimeout(getFavoritesCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const existing = await col.findOne({ userId, restaurantId });
    if (existing) {
      throw new FavoritesError("Restaurant is already in favorites", 409, "DUPLICATE_FAVORITE");
    }
    const favorite: Favorite = {
      userId,
      restaurantId,
      createdAt: new Date().toISOString(),
    };
    await col.insertOne(favorite);
    return favorite;
  }

  if (storeIsFavorited(userId, restaurantId)) {
    throw new FavoritesError("Restaurant is already in favorites", 409, "DUPLICATE_FAVORITE");
  }

  return storeAddFavorite(userId, restaurantId);
}

export async function removeUserFavorite(userId: string, restaurantId: string): Promise<void> {
  assertValidRestaurantId(restaurantId);

  if (isMongoConfigured()) {
    const col = await withTimeout(getFavoritesCollection(), MONGODB_COLLECTION_TIMEOUT_MS);
    const res = await col.deleteOne({ userId, restaurantId });
    if (res.deletedCount === 0) {
      throw new FavoritesError("Favorite not found", 404, "FAVORITE_NOT_FOUND");
    }
    return;
  }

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

async function assertRestaurantExists(restaurantId: string): Promise<void> {
  if (isMongoConfigured()) {
    const dbMatch = await findPublishedRestaurantByIdOrSlug(restaurantId);
    if (dbMatch) return;
  }
  if (!getRestaurantById(restaurantId)) {
    throw new FavoritesError("Restaurant not found", 404, "RESTAURANT_NOT_FOUND");
  }
}
