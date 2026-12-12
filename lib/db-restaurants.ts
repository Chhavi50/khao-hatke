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

function mapMongoRestaurant(doc: Restaurant & { _id?: unknown }, defaultFlags = false): Restaurant {
  const { _id, ...rest } = doc;
  return {
    ...rest,
    id: rest.id || String(_id),
    published: defaultFlags ? true : (rest.published ?? true),
    active: defaultFlags ? true : (rest.active ?? true),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
}

export async function findPublishedRestaurants(
  options: RestaurantQueryOptions = {}
): Promise<Restaurant[]> {
  const { query = "", city = "", category, limit = 50 } = options;

  if (isMongoConfigured()) {
    const collection = await withTimeout(getRestaurantsCollection(), 3500);

    const mongoFilter: Record<string, unknown> = {
      published: { $ne: false },
      active: { $ne: false },
    };

    if (city && city.toLowerCase() !== "all") {
      mongoFilter.city = { $regex: new RegExp(`^${escapeRegex(city)}$`, "i") };
    }

    if (category) {
      const catRegex = new RegExp(`^${escapeRegex(category)}$`, "i");
      mongoFilter.$or = [
        { category: { $regex: catRegex } },
        { cuisines: { $elemMatch: { $regex: catRegex } } },
      ];
    }

    if (query.trim()) {
      const regex = { $regex: new RegExp(escapeRegex(query.trim()), "i") };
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

    return docs.map((doc) => mapMongoRestaurant(doc as Restaurant & { _id?: unknown }, true));
  }

  // Local fallback only when MongoDB is not configured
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
 * Fetches a single published restaurant by id or slug from MongoDB (or local demo store if unconfigured).
 */
export async function findPublishedRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (!idOrSlug) return null;

  if (isMongoConfigured()) {
    const collection = await withTimeout(getRestaurantsCollection(), 3500);
    const doc = await collection.findOne({
      $or: [{ id: idOrSlug }, { slug: idOrSlug }],
      published: { $ne: false },
      active: { $ne: false },
    });

    return doc ? mapMongoRestaurant(doc as Restaurant & { _id?: unknown }, true) : null;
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
    const collection = await withTimeout(getRestaurantsCollection(), 3500);
    const docs = await collection
      .find({
        $or: [{ id: { $in: ids } }, { slug: { $in: ids } }],
        published: { $ne: false },
        active: { $ne: false },
      })
      .toArray();

    return docs.map((doc) => mapMongoRestaurant(doc as Restaurant & { _id?: unknown }, true));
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
    const collection = await withTimeout(getRestaurantsCollection(), 3500);
    const docs = await collection.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();
    return docs.map((doc) => mapMongoRestaurant(doc as Restaurant & { _id?: unknown }));
  }

  return [...getLocalStore()];
}

export async function findAdminRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getRestaurantsCollection(), 3500);
    const doc = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
    return doc ? mapMongoRestaurant(doc as Restaurant & { _id?: unknown }) : null;
  }

  const store = getLocalStore();
  const match = store.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  return match ?? null;
}

export async function createAdminRestaurant(
  restaurant: Restaurant
): Promise<Restaurant> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getRestaurantsCollection(), 4000);
    await collection.insertOne(restaurant);
    return restaurant;
  }

  const store = getLocalStore();
  store.unshift(restaurant);
  return restaurant;
}

export async function updateAdminRestaurant(
  idOrSlug: string,
  updates: Partial<Restaurant>
): Promise<Restaurant | null> {
  const nextUpdates = {
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  if (isMongoConfigured()) {
    const collection = await withTimeout(getRestaurantsCollection(), 4000);
    await collection.updateOne(
      { $or: [{ id: idOrSlug }, { slug: idOrSlug }] },
      { $set: nextUpdates }
    );
    const updated = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
    return updated ? mapMongoRestaurant(updated as Restaurant & { _id?: unknown }) : null;
  }

  const store = getLocalStore();
  const idx = store.findIndex((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (idx === -1) return null;

  store[idx] = {
    ...store[idx],
    ...nextUpdates,
  };
  return store[idx];
}

export async function deleteAdminRestaurant(idOrSlug: string): Promise<boolean> {
  if (isMongoConfigured()) {
    const collection = await withTimeout(getRestaurantsCollection(), 4000);
    const result = await collection.deleteOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
    return result.deletedCount > 0;
  }

  const store = getLocalStore();
  const idx = store.findIndex((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (idx === -1) return false;
  store.splice(idx, 1);
  return true;
}
