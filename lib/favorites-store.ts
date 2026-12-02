import { getMongoDb, isMongoConfigured, withTimeout } from "@/lib/mongodb";
import type { Favorite } from "@/types";

/**
 * In-memory fallback store used only when MongoDB is not configured.
 */
const favoritesByUser = new Map<string, Map<string, Favorite>>();
let favoritesIndexCreated = false;

function userFavorites(userId: string): Map<string, Favorite> {
  let store = favoritesByUser.get(userId);
  if (!store) {
    store = new Map();
    favoritesByUser.set(userId, store);
  }
  return store;
}

async function getFavoritesCollection() {
  const db = await getMongoDb();
  const collection = db.collection<Favorite>("favorites");
  if (!favoritesIndexCreated) {
    favoritesIndexCreated = true;
    Promise.all([
      collection.createIndex({ userId: 1, restaurantId: 1 }, { unique: true }),
      collection.createIndex({ userId: 1, createdAt: -1 }),
    ]).catch((err) => {
      console.warn("[MongoDB] Favorites index warning:", (err as Error).message);
    });
  }
  return collection;
}

export async function listFavorites(userId: string): Promise<Favorite[]> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getFavoritesCollection(), 3000);
    const docs = await collection
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();
    return docs.map(({ userId: uid, restaurantId, createdAt }) => ({
      userId: uid,
      restaurantId,
      createdAt,
    }));
  }

  return [...userFavorites(userId).values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function isFavorited(userId: string, restaurantId: string): Promise<boolean> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getFavoritesCollection(), 3000);
    const doc = await collection.findOne({ userId, restaurantId });
    return Boolean(doc);
  }

  return userFavorites(userId).has(restaurantId);
}

export async function addFavorite(userId: string, restaurantId: string): Promise<Favorite> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getFavoritesCollection(), 3000);
    const existing = await collection.findOne({ userId, restaurantId });
    if (existing) {
      return {
        userId: existing.userId,
        restaurantId: existing.restaurantId,
        createdAt: existing.createdAt,
      };
    }

    const favorite: Favorite = {
      userId,
      restaurantId,
      createdAt: new Date().toISOString(),
    };
    await collection.insertOne({ ...favorite });
    return favorite;
  }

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

export async function removeFavorite(userId: string, restaurantId: string): Promise<boolean> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getFavoritesCollection(), 3000);
    const result = await collection.deleteOne({ userId, restaurantId });
    return result.deletedCount > 0;
  }

  return userFavorites(userId).delete(restaurantId);
}
