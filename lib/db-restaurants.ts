import { getRestaurantsCollection, isMongoConfigured, withTimeout } from "@/lib/mongodb";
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

function getLocalStore(): Restaurant[] {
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

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 2500);

      const mongoFilter: Record<string, unknown> = {
        published: { $ne: false },
        active: { $ne: false },
      };

      if (city && city.toLowerCase() !== "all") {
        mongoFilter.city = { $regex: new RegExp(`^${city}$`, "i") };
      }

      if (category) {
        mongoFilter.$or = [
          { category: { $regex: new RegExp(`^${category}$`, "i") } },
          { cuisines: { $elemMatch: { $regex: new RegExp(`^${category}$`, "i") } } },
        ];
      }

      if (query.trim()) {
        const q = query.trim().replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
        const regex = { $regex: new RegExp(q, "i") };
        const queryOr = [
          { name: regex },
          { description: regex },
          { address: regex },
          { locality: regex },
          { category: regex },
          { cuisines: { $elemMatch: regex } },
        ];

        if (mongoFilter.$or) {
          mongoFilter.$and = [{ $or: mongoFilter.$or }, { $or: queryOr }];
          delete mongoFilter.$or;
        } else {
          mongoFilter.$or = queryOr;
        }
      }

      const docs = await collection
        .find(mongoFilter)
        .sort({ rating: -1, createdAt: -1 })
        .limit(limit)
        .toArray();

      if (docs.length > 0) {
        return docs.map((doc) => {
          const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
          return {
            ...rest,
            id: rest.id || String(_id),
            published: true,
            active: true,
          };
        });
      }
    } catch (error) {
      console.warn("[MongoDB] findPublishedRestaurants failed, falling back to local:", (error as Error).message);
    }
  }

  // Local fallback
  const store = getLocalStore();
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

/**
 * Fetches a single published restaurant by id or slug from MongoDB or fallback.
 */
export async function findPublishedRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (!idOrSlug) return null;

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 2500);
      const doc = await collection.findOne({
        $or: [{ id: idOrSlug }, { slug: idOrSlug }],
        published: { $ne: false },
        active: { $ne: false },
      });

      if (doc) {
        const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
        return {
          ...rest,
          id: rest.id || String(_id),
          published: true,
          active: true,
        };
      }
    } catch (error) {
      console.warn(`[MongoDB] findPublishedRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
    }
  }

  const store = getLocalStore();
  const match = store.find(
    (r) =>
      (r.id === idOrSlug || r.slug === idOrSlug) &&
      (r.published ?? true) &&
      (r.active ?? true)
  );
  return match ?? null;
}

/**
 * Resolves multiple published restaurants by IDs or slugs.
 */
export async function findPublishedRestaurantsByIds(
  ids: string[]
): Promise<Restaurant[]> {
  if (!Array.isArray(ids) || ids.length === 0) return [];

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 2500);
      const docs = await collection
        .find({
          $or: [{ id: { $in: ids } }, { slug: { $in: ids } }],
          published: { $ne: false },
          active: { $ne: false },
        })
        .toArray();

      if (docs.length > 0) {
        return docs.map((doc) => {
          const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
          return {
            ...rest,
            id: rest.id || String(_id),
            published: true,
            active: true,
          };
        });
      }
    } catch (error) {
      console.warn("[MongoDB] findPublishedRestaurantsByIds failed:", (error as Error).message);
    }
  }

  const store = getLocalStore();
  const idSet = new Set(ids);
  return store.filter(
    (r) =>
      (idSet.has(r.id) || idSet.has(r.slug)) &&
      (r.published ?? true) &&
      (r.active ?? true)
  );
}

export async function getAllAdminRestaurants(): Promise<Restaurant[]> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 2500);
      const docs = await collection.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();
      if (docs.length > 0) {
        return docs.map((doc) => {
          const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
          return {
            ...rest,
            id: rest.id || String(_id),
            published: rest.published ?? true,
            active: rest.active ?? true,
          };
        });
      }
    } catch (error) {
      console.warn("[MongoDB] getAllAdminRestaurants failed:", (error as Error).message);
    }
  }

  return [...getLocalStore()];
}

export async function findAdminRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 2500);
      const doc = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
      if (doc) {
        const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
        return {
          ...rest,
          id: rest.id || String(_id),
          published: rest.published ?? true,
          active: rest.active ?? true,
        };
      }
    } catch (error) {
      console.warn(`[MongoDB] findAdminRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
    }
  }

  const store = getLocalStore();
  const match = store.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  return match ?? null;
}

export async function createAdminRestaurant(
  restaurant: Restaurant
): Promise<Restaurant> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      await collection.insertOne(restaurant);
    } catch (error) {
      console.error("[MongoDB] createAdminRestaurant error:", (error as Error).message);
    }
  }

  const store = getLocalStore();
  store.unshift(restaurant);
  return restaurant;
}

export async function updateAdminRestaurant(
  idOrSlug: string,
  updates: Partial<Restaurant>
): Promise<Restaurant | null> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      await collection.updateOne(
        { $or: [{ id: idOrSlug }, { slug: idOrSlug }] },
        { $set: updates }
      );
      const updated = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
      if (updated) {
        const { _id, ...rest } = updated as unknown as { _id?: unknown } & Restaurant;
        return {
          ...rest,
          id: rest.id || String(_id),
        };
      }
    } catch (error) {
      console.error("[MongoDB] updateAdminRestaurant error:", (error as Error).message);
    }
  }

  const store = getLocalStore();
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
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const result = await collection.deleteOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
      if (result.deletedCount > 0) {
        const store = getLocalStore();
        const idx = store.findIndex((r) => r.id === idOrSlug || r.slug === idOrSlug);
        if (idx !== -1) store.splice(idx, 1);
        return true;
      }
    } catch (error) {
      console.error("[MongoDB] deleteAdminRestaurant error:", (error as Error).message);
    }
  }

  const store = getLocalStore();
  const idx = store.findIndex((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (idx === -1) return false;
  store.splice(idx, 1);
  return true;
}
