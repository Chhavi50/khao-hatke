import { getRestaurantsCollection, isMongoConfigured, withTimeout } from "@/lib/mongodb";
import { restaurants as demoRestaurants } from "@/data/restaurants";
import type { Restaurant } from "@/types";

export interface RestaurantQueryOptions {
  query?: string;
  city?: string;
  category?: string;
  limit?: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
}

function shouldAllowDemoFallback(): boolean {
  return !isMongoConfigured() || process.env.NODE_ENV !== "production";
}

function cleanDoc(doc: Record<string, unknown>): Restaurant {
  const { _id, ...rest } = doc;
  return {
    ...(rest as unknown as Restaurant),
    id: (rest.id as string) || String(_id),
  };
}

function sanitizeRestaurantUpdates(updates: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  const stringFields = [
    "name",
    "description",
    "image",
    "city",
    "address",
    "locality",
    "state",
    "postalCode",
    "category",
    "openingHours",
    "contactPhone",
    "phoneNumber",
    "websiteUri",
    "directionsUrl",
    "offer",
  ] as const;

  for (const field of stringFields) {
    if (typeof updates[field] === "string") {
      sanitized[field] = updates[field].trim();
    }
  }

  if (typeof sanitized.contactPhone === "string" && sanitized.contactPhone) {
    sanitized.phoneNumber = sanitized.contactPhone;
  }

  const stringArrayFields = ["images", "cuisines", "tags", "features"] as const;
  for (const field of stringArrayFields) {
    if (Array.isArray(updates[field])) {
      sanitized[field] = (updates[field] as unknown[])
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim());
    }
  }

  if (typeof updates.priceForTwo === "number" && Number.isFinite(updates.priceForTwo) && updates.priceForTwo >= 0) {
    sanitized.priceForTwo = updates.priceForTwo;
  }

  if (typeof updates.rating === "number" && Number.isFinite(updates.rating)) {
    sanitized.rating = Math.min(Math.max(updates.rating, 0), 5);
  }

  if (typeof updates.isVeg === "boolean") sanitized.isVeg = updates.isVeg;
  if (typeof updates.openNow === "boolean") sanitized.openNow = updates.openNow;
  if (typeof updates.published === "boolean") sanitized.published = updates.published;
  if (typeof updates.active === "boolean") sanitized.active = updates.active;

  if (updates.coordinates && typeof updates.coordinates === "object") {
    const coords = updates.coordinates as { lat?: unknown; lng?: unknown };
    if (
      typeof coords.lat === "number" &&
      typeof coords.lng === "number" &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng)
    ) {
      sanitized.coordinates = { lat: coords.lat, lng: coords.lng };
    }
  }

  if (updates.dietary && typeof updates.dietary === "object") {
    const d = updates.dietary as { isVeg?: unknown; isVegan?: unknown };
    sanitized.dietary = {
      isVeg: Boolean(d.isVeg),
      isVegan: Boolean(d.isVegan),
    };
  }

  if (updates.serviceModes && typeof updates.serviceModes === "object") {
    const s = updates.serviceModes as { dineIn?: unknown; takeaway?: unknown; delivery?: unknown };
    sanitized.serviceModes = {
      dineIn: Boolean(s.dineIn),
      takeaway: Boolean(s.takeaway),
      delivery: Boolean(s.delivery),
    };
  }

  return sanitized;
}

/**
 * Fetches published and active restaurants from MongoDB Atlas / Local MongoDB.
 * In development (or when MongoDB is unconfigured), falls back to curated demo data.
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
        mongoFilter.city = { $regex: new RegExp(`^${escapeRegex(city.trim())}$`, "i") };
      }

      if (category) {
        const escapedCat = escapeRegex(category.trim());
        mongoFilter.$or = [
          { category: { $regex: new RegExp(`^${escapedCat}$`, "i") } },
          { cuisines: { $elemMatch: { $regex: new RegExp(`^${escapedCat}$`, "i") } } },
        ];
      }

      if (query.trim()) {
        const q = escapeRegex(query.trim());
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

      if (docs.length > 0 || !shouldAllowDemoFallback()) {
        return docs.map((doc) => cleanDoc(doc as unknown as Record<string, unknown>));
      }
    } catch (error) {
      console.error("[MongoDB] findPublishedRestaurants failed:", (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  // Demo fallback (only when unconfigured or non-production)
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
      if (!shouldAllowDemoFallback()) {
        return null;
      }
    } catch (error) {
      console.error(`[MongoDB] findPublishedRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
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

      if (!shouldAllowDemoFallback()) {
        return found;
      }
    } catch (error) {
      console.error("[MongoDB] findPublishedRestaurantsByIds failed:", (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
    }
  }

  // Fill in any IDs not found in MongoDB from demoRestaurants (dev/unconfigured only)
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
 * In development, merges unseeded demo records so the full directory can be managed.
 */
export async function getAllAdminRestaurants(): Promise<Restaurant[]> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRestaurantsCollection(), 4000);
      const docs = await collection.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();
      const mongoRestaurants = docs.map((doc) => cleanDoc(doc as unknown as Record<string, unknown>));

      if (!shouldAllowDemoFallback()) {
        return mongoRestaurants;
      }

      const managedIds = new Set(
        mongoRestaurants.flatMap((r) => [r.id, r.slug].filter(Boolean))
      );

      const unseededDemos = demoRestaurants
        .filter((r) => !managedIds.has(r.id) && !managedIds.has(r.slug))
        .map((r) => ({
          ...r,
          published: r.published ?? true,
          active: r.active ?? true,
        }));

      return [...mongoRestaurants, ...unseededDemos];
    } catch (error) {
      console.error("[MongoDB] getAllAdminRestaurants query failed:", (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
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
      if (!shouldAllowDemoFallback()) {
        return null;
      }
    } catch (error) {
      console.error(`[MongoDB] findAdminRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
      if (!shouldAllowDemoFallback()) {
        throw error;
      }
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
 * Admin: Updates an existing restaurant in MongoDB using a strict field allowlist.
 * If the restaurant originates from demo data in dev and has not been written to MongoDB yet,
 * it is automatically seeded into MongoDB with the requested updates applied.
 */
export async function updateAdminRestaurant(
  idOrSlug: string,
  updates: Partial<Restaurant>
): Promise<Restaurant | null> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const existing = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });

  const now = new Date().toISOString();
  const sanitized = sanitizeRestaurantUpdates(updates as Record<string, unknown>);

  const payloadToSet: Record<string, unknown> = {
    ...sanitized,
    updatedAt: now,
    lastUpdated: now.split("T")[0],
  };

  if (existing) {
    await collection.updateOne(
      { $or: [{ id: idOrSlug }, { slug: idOrSlug }] },
      { $set: payloadToSet }
    );
    const updated = await collection.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });
    return updated ? cleanDoc(updated as unknown as Record<string, unknown>) : null;
  }

  if (shouldAllowDemoFallback()) {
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
  }

  return null;
}

/**
 * Admin: Deletes a restaurant from MongoDB.
 */
export async function deleteAdminRestaurant(idOrSlug: string): Promise<boolean> {
  const collection = await withTimeout(getRestaurantsCollection(), 5000);
  const result = await collection.deleteOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] });

  if (result.deletedCount > 0) {
    return true;
  }

  if (shouldAllowDemoFallback()) {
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
  }

  return false;
}
