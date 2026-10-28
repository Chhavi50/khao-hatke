import { getRestaurantsCollection, isMongoConfigured } from "@/lib/mongodb";
import type { Restaurant } from "@/types";

export interface RestaurantQueryOptions {
  query?: string;
  city?: string;
  category?: string;
  limit?: number;
}

export async function findPublishedRestaurants(
  options: RestaurantQueryOptions = {}
): Promise<Restaurant[]> {
  if (!isMongoConfigured()) return [];

  const { query = "", city = "", category, limit = 50 } = options;

  try {
    const collection = await getRestaurantsCollection();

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

    return docs.map((doc) => {
      const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
      return {
        ...rest,
        id: rest.id || String(_id),
        published: true,
        active: true,
      };
    });
  } catch (error) {
    console.warn("[MongoDB] findPublishedRestaurants query failed, falling back:", (error as Error).message);
    return [];
  }
}

export async function findPublishedRestaurantByIdOrSlug(
  idOrSlug: string
): Promise<Restaurant | null> {
  if (!isMongoConfigured() || !idOrSlug) return null;

  try {
    const collection = await getRestaurantsCollection();
    const doc = await collection.findOne({
      $or: [{ id: idOrSlug }, { slug: idOrSlug }],
      published: { $ne: false },
      active: { $ne: false },
    });

    if (!doc) return null;

    const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
    return {
      ...rest,
      id: rest.id || String(_id),
      published: true,
      active: true,
    };
  } catch (error) {
    console.warn(`[MongoDB] findPublishedRestaurantByIdOrSlug(${idOrSlug}) failed:`, (error as Error).message);
    return null;
  }
}

export async function findPublishedRestaurantsByIds(
  ids: string[]
): Promise<Restaurant[]> {
  if (!isMongoConfigured() || !Array.isArray(ids) || ids.length === 0) return [];

  try {
    const collection = await getRestaurantsCollection();
    const docs = await collection
      .find({
        $or: [{ id: { $in: ids } }, { slug: { $in: ids } }],
        published: { $ne: false },
        active: { $ne: false },
      })
      .toArray();

    return docs.map((doc) => {
      const { _id, ...rest } = doc as unknown as { _id?: unknown } & Restaurant;
      return {
        ...rest,
        id: rest.id || String(_id),
        published: true,
        active: true,
      };
    });
  } catch (error) {
    console.warn("[MongoDB] findPublishedRestaurantsByIds failed:", (error as Error).message);
    return [];
  }
}
