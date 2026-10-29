import { getRestaurantsCollection, isMongoConfigured, withTimeout } from "@/lib/mongodb";
import { restaurants as demoRestaurants } from "@/data/restaurants";
import type { Restaurant } from "@/types";

export interface RestaurantQueryOptions {
  query?: string;
  city?: string;
  category?: string;
  limit?: number;
}

function cleanDoc(doc: Record<string, unknown>): Restaurant {
  const { _id, ...rest } = doc;
  return {
    ...(rest as unknown as Restaurant),
    id: (rest.id as string) || String(_id),
  };
}

/**
 * Fetches published and active restaurants from MongoDB Atlas / Local MongoDB.
 * Gracefully falls back to curated demo data if MongoDB is unreachable or unconfigured.
 */
export async function findPublishedRestaurants(
  options: RestaurantQueryOptions = {}
): Promise<Restaurant[]> {
  const { query = "", city = "", category, limit = 50 } = options;

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 4000);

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
        return docs.map(cleanDoc);
      }
    } catch (error) {
      console.warn("[MongoDB] findPublishedRestaurants failed, falling back:", (error as Error).message);
    }
  }

  // Demo fallback
  let fallback = demoRestaurants.map((r) => ({
    ...r,
    published: r.published ?? true,
    active: r.active ?? true,
  }));

  if (city && city.toLowerCase() !== "all") {
    fallback = fallback.filter((r) => r.city.toLowerCase() === city.toLowerCase());
  }

  if (category) {
    const cat = category.toLowerCase();
    fallback = fallback.filter(
      (r) => r.category.toLowerCase() === cat || r.cuisines.some((c) => c.toLowerCase() === cat)
    );
  }

  if (query.trim()) {
    const q = query.trim().toLowerCase();
    fallback = fallback.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.address?.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.cuisines.some((c) => c.toLowerCase().includes(q))
    );
  }

  return fallback.slice(0, limit);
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
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const doc = await collection.findOne({
        $or: [{ id: idOrSlug }, { slug: idOrSlug }],
        published: { $ne: false },
        active: { $ne: false },
      });

      if (doc) {
        return cleanDoc(doc as unknown as Record<string, unknown>);
      }
    } catch (error) {
      console.warn(`[MongoDB] findPublishedRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
    }
  }

  const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demo) {
    return {
      ...demo,
      published: demo.published ?? true,
      active: demo.active ?? true,
    };
  }

  return null;
}

/**
 * Resolves multiple published restaurants by IDs or slugs.
 */
export async function findPublishedRestaurantsByIds(
  ids: string[]
): Promise<Restaurant[]> {
  if (!Array.isArray(ids) || ids.length === 0) return [];

  const found: Restaurant[] = [];
  const foundIdentifiers = new Set<string>();

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const docs = await collection
        .find({
          $or: [{ id: { $in: ids } }, { slug: { $in: ids } }],
          published: { $ne: false },
          active: { $ne: false },
        })
        .toArray();

      for (const doc of docs) {
        const item = cleanDoc(doc as unknown as Record<string, unknown>);
        found.push(item);
        foundIdentifiers.add(item.id);
        if (item.slug) foundIdentifiers.add(item.slug);
      }
    } catch (error) {
      console.warn("[MongoDB] findPublishedRestaurantsByIds failed:", (error as Error).message);
    }
  }

  // Fill in any IDs not found in MongoDB from demoRestaurants
  for (const id of ids) {
    if (!foundIdentifiers.has(id)) {
      const demo = demoRestaurants.find((r) => r.id === id || r.slug === id);
      if (demo) {
        found.push({
          ...demo,
          published: demo.published ?? true,
          active: demo.active ?? true,
        });
        foundIdentifiers.add(demo.id);
      }
    }
  }

  return found;
}

/**
 * Admin: Fetches all restaurants from MongoDB (published, draft, inactive).
 * If MongoDB is only partially seeded, merges unseeded demo records so the full directory can be managed.
 */
export async function getAllAdminRestaurants(): Promise<Restaurant[]> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 4000);
      const docs = await collection.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();

      const mongoRestaurants = docs.map((doc) => cleanDoc(doc as unknown as Record<string, unknown>));

      // Build index of managed restaurants in MongoDB
      const managedIds = new Set(
        mongoRestaurants.flatMap((r) => [r.id, r.slug].filter(Boolean))
      );

      // Merge unseeded demo restaurants so they are accessible for editing
      const unseededDemos = demoRestaurants
        .filter((r) => !managedIds.has(r.id) && !managedIds.has(r.slug))
        .map((r) => ({
          ...r,
          published: r.published ?? true,
          active: r.active ?? true,
        }));

      return [...mongoRestaurants, ...unseededDemos];
    } catch (error) {
      console.warn("[MongoDB] getAllAdminRestaurants query failed, falling back:", (error as Error).message);
    }
  }

  return demoRestaurants.map((r) => ({
    ...r,
    published: r.published ?? true,
    active: r.active ?? true,
  }));
}

/**
 * Admin: Finds any restaurant by ID or slug (including drafts and inactive).
 */
export async function findAdminRestaurantByIdOrSlug(idOrSlug: string): Promise<Restaurant | null> {
  if (!idOrSlug) return null;

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 3000);
      const doc = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
      if (doc) {
        return cleanDoc(doc as unknown as Record<string, unknown>);
      }
    } catch (error) {
      console.warn(`[MongoDB] findAdminRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
    }
  }

  const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demo) {
    return {
      ...demo,
      published: demo.published ?? true,
      active: demo.active ?? true,
    };
  }

  return null;
}

/**
 * Admin: Creates a new restaurant document in MongoDB.
 */
export async function createAdminRestaurant(restaurant: Restaurant): Promise<Restaurant> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const now = new Date().toISOString();

  const docToInsert: Restaurant = {
    ...restaurant,
    createdAt: restaurant.createdAt || now,
    updatedAt: now,
    lastUpdated: now.split("T")[0],
    published: restaurant.published !== undefined ? Boolean(restaurant.published) : true,
    active: restaurant.active !== undefined ? Boolean(restaurant.active) : true,
  };

  await collection.insertOne(docToInsert);
  return docToInsert;
}

/**
 * Admin: Updates an existing restaurant in MongoDB.
 * If the restaurant originates from demo data and has not been written to MongoDB yet,
 * it is automatically seeded into MongoDB with the requested updates applied.
 */
export async function updateAdminRestaurant(
  idOrSlug: string,
  updates: Partial<Restaurant>
): Promise<Restaurant | null> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const existing = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });

  const now = new Date().toISOString();

  // Strip immutable / reserved fields from update payload
  const {
    _id: _ignoredId,
    id: _ignoredPropId,
    slug: _ignoredSlug,
    createdAt: _ignoredCreatedAt,
    ...cleanUpdates
  } = updates as Record<string, unknown>;

  const payloadToSet: Record<string, unknown> = {
    ...cleanUpdates,
    updatedAt: now,
    lastUpdated: now.split("T")[0],
  };

  if (typeof payloadToSet.name === "string") payloadToSet.name = payloadToSet.name.trim();
  if (typeof payloadToSet.city === "string") payloadToSet.city = payloadToSet.city.trim();
  if (payloadToSet.contactPhone) payloadToSet.phoneNumber = String(payloadToSet.contactPhone).trim();

  if (existing) {
    await collection.updateOne(
      { $or: [{ id: idOrSlug }, { slug: idOrSlug }] },
      { $set: payloadToSet }
    );
    const updated = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
    return updated ? cleanDoc(updated as unknown as Record<string, unknown>) : null;
  }

  // If not in MongoDB, check if it exists in demoRestaurants and upsert it into MongoDB
  const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demo) {
    const newDoc: Restaurant = {
      ...demo,
      ...(payloadToSet as unknown as Partial<Restaurant>),
      id: demo.id,
      slug: demo.slug,
      createdAt: now,
      updatedAt: now,
      lastUpdated: now.split("T")[0],
      published: payloadToSet.published !== undefined ? Boolean(payloadToSet.published) : (demo.published ?? true),
      active: payloadToSet.active !== undefined ? Boolean(payloadToSet.active) : (demo.active ?? true),
    };
    await collection.insertOne(newDoc);
    return newDoc;
  }

  return null;
}

/**
 * Admin: Deletes a restaurant from MongoDB.
 * If it is a demo restaurant not yet stored in MongoDB, marks it as inactive/unpublished in MongoDB
 * so it will no longer appear in the UI.
 */
export async function deleteAdminRestaurant(idOrSlug: string): Promise<boolean> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const result = await collection.deleteOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });

  if (result.deletedCount > 0) {
    return true;
  }

  // If not found in MongoDB, check demo data and mark inactive in MongoDB
  const demo = demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  if (demo) {
    const now = new Date().toISOString();
    await collection.insertOne({
      ...demo,
      published: false,
      active: false,
      createdAt: now,
      updatedAt: now,
    });
    return true;
  }

  return false;
}
