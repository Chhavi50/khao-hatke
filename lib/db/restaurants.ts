import { getPublicSupabaseClient } from "@/lib/supabase/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  findPublishedRestaurants,
  findPublishedRestaurantByIdOrSlug,
  getAllAdminRestaurants,
} from "@/lib/db-restaurants";
import {
  findMenuItemsByRestaurant,
  findPriceComparisonsByRestaurant,
  findReviewsByRestaurant,
  getContentCollectionCounts,
} from "@/lib/db-content";
import { findPublicDeals } from "@/lib/db-deals";
import { isMongoConfigured } from "@/lib/mongodb";
import {
  restaurants as demoRestaurants,
  menuItems as demoMenuItems,
  priceRowsByRestaurant,
  dishPriceComparisonsByRestaurant,
  reviews as demoReviews,
} from "@/data/restaurants";
import { deals as demoDeals } from "@/data/deals";
import {
  mapDbRestaurantToModel,
  mapDbMenuItemToModel,
  mapDbDealToModel,
  mapDbPriceComparisonToRow,
  type DbRestaurant,
  type DbMenuItem,
  type DbDeal,
  type DbPriceComparison,
} from "./mappers";
import type {
  Deal,
  DishPriceComparison,
  MenuItem,
  PriceRow,
  Restaurant,
  Review,
} from "@/types";

export interface RestaurantQueryOptions {
  status?: "published" | "draft" | "archived" | "all";
  city?: string;
  category?: string;
  query?: string;
  limit?: number;
}

/**
 * Generates a clean URL slug from a restaurant name.
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapRestaurantToDbRestaurant(r: Restaurant, index: number): DbRestaurant {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    short_description: r.description,
    full_description: r.description,
    address: r.address,
    city: r.city,
    locality: r.locality || r.address.split(",")[0] || null,
    state: r.state || "Punjab / Chandigarh",
    postal_code: r.postalCode || null,
    latitude: r.coordinates?.lat || null,
    longitude: r.coordinates?.lng || null,
    category: r.category,
    cuisines: r.cuisines,
    tags: r.tags,
    features: r.features,
    price_range: r.priceForTwo,
    average_rating: r.rating,
    review_count: r.reviewCount,
    opening_hours: r.openingHours,
    phone: r.phoneNumber || r.contactPhone || null,
    website: r.websiteUri || null,
    primary_image: r.image,
    gallery_images: r.images,
    is_veg: r.isVeg,
    best_price: r.bestPrice,
    listed_price: r.listedPrice,
    offer_text: r.offer || null,
    featured: index < 3,
    status: (r.published === false ? "draft" : (!r.active ? "archived" : "published")) as "published" | "draft" | "archived",
    source_type: (r.listingSource === "google_places" ? "google_places" : "curated") as "curated" | "google_places",
    google_place_id: r.googlePlaceId || null,
    created_at: r.createdAt || new Date().toISOString(),
    updated_at: r.updatedAt || new Date().toISOString(),
  };
}

/**
 * Fetches published restaurants for public consumption.
 * Priority: MongoDB Database -> Supabase Database -> fallback to curated demo list.
 */
export async function getPublishedRestaurants(options: RestaurantQueryOptions = {}): Promise<Restaurant[]> {
  if (isMongoConfigured()) {
    try {
      const mongoResults = await findPublishedRestaurants({
        city: options.city,
        category: options.category,
        query: options.query,
        limit: options.limit,
      });
      if (mongoResults.length > 0 || process.env.NODE_ENV === "production") {
        return mongoResults;
      }
    } catch (err) {
      console.error("[getPublishedRestaurants] MongoDB query failed:", err);
      if (process.env.NODE_ENV === "production") {
        throw err;
      }
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getPublicSupabaseClient();
      if (supabase) {
        let q = supabase
          .from("restaurants")
          .select("*")
          .eq("status", "published")
          .order("created_at", { ascending: false });

        if (options.city) {
          q = q.ilike("city", `%${options.city}%`);
        }
        if (options.category) {
          q = q.eq("category", options.category);
        }
        if (options.limit) {
          q = q.limit(options.limit);
        }

        const { data, error } = await q;

        if (!error && Array.isArray(data) && data.length > 0) {
          return (data as DbRestaurant[]).map(mapDbRestaurantToModel);
        }
      }
    } catch (err) {
      console.warn("[getPublishedRestaurants] Supabase query failed, using fallback:", err);
    }
  }

  // Graceful fallback to existing curated demo data
  let filtered = [...demoRestaurants];
  if (options.city) {
    const c = options.city.toLowerCase();
    const cityMatches = filtered.filter((r) => r.city.toLowerCase() === c);
    if (cityMatches.length > 0) filtered = cityMatches;
  }
  if (options.category) {
    const cat = options.category.toLowerCase();
    filtered = filtered.filter(
      (r) => r.category.toLowerCase() === cat || r.cuisines.some((c) => c.toLowerCase() === cat)
    );
  }
  if (options.limit) {
    filtered = filtered.slice(0, options.limit);
  }
  return filtered;
}

/**
 * Fetches all restaurants for the admin panel (including drafts, archived).
 */
export async function getAllRestaurantsForAdmin(): Promise<DbRestaurant[]> {
  if (isMongoConfigured()) {
    try {
      const all = await getAllAdminRestaurants();
      if (all.length > 0) {
        return all.map(mapRestaurantToDbRestaurant);
      }
    } catch (err) {
      console.warn("[getAllRestaurantsForAdmin] MongoDB query failed:", err);
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = createAdminClient() || getPublicSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*")
        .order("updated_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        return data as DbRestaurant[];
      }
    }
  }

  // Fallback demo data converted to DbRestaurant format for admin inspection
  return demoRestaurants.map(mapRestaurantToDbRestaurant);
}

/**
 * Fetches a single restaurant by ID or Slug.
 * Checks MongoDB first, then Supabase, then demo fallback.
 */
export async function getRestaurantByIdOrSlugDb(idOrSlug: string): Promise<Restaurant | undefined> {
  if (isMongoConfigured()) {
    try {
      const mongoMatch = await findPublishedRestaurantByIdOrSlug(idOrSlug);
      if (mongoMatch) return mongoMatch;
    } catch (err) {
      console.warn(`[getRestaurantByIdOrSlugDb] MongoDB query failed for ${idOrSlug}:`, err);
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getPublicSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("restaurants")
          .select("*")
          .or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`)
          .maybeSingle();

        if (!error && data) {
          return mapDbRestaurantToModel(data as DbRestaurant);
        }
      }
    } catch (err) {
      console.warn("[getRestaurantByIdOrSlugDb] Supabase query failed:", err);
    }
  }

  // Fallback to static demo restaurants
  return demoRestaurants.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
}

/**
 * Fetches menu items for a restaurant (MongoDB -> Supabase -> demo fallback in dev).
 */
export async function getMenuItemsDb(restaurantId: string): Promise<MenuItem[]> {
  if (isMongoConfigured()) {
    const mongoItems = await findMenuItemsByRestaurant(restaurantId);
    if (mongoItems.length > 0 || process.env.NODE_ENV === "production") {
      return mongoItems;
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getPublicSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("menu_items")
          .select("*")
          .eq("restaurant_id", restaurantId)
          .eq("is_available", true)
          .order("created_at", { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          return (data as DbMenuItem[]).map(mapDbMenuItemToModel);
        }
      }
    } catch (err) {
      console.warn("[getMenuItemsDb] Supabase query failed:", err);
    }
  }

  // Fallback demo menu items
  return demoMenuItems.filter((m) => m.restaurantId === restaurantId);
}

/**
 * Fetches price comparisons for a restaurant (MongoDB -> Supabase -> demo fallback in dev).
 */
export async function getPriceComparisonsDb(restaurantId: string): Promise<DishPriceComparison[]> {
  if (isMongoConfigured()) {
    const mongoComparisons = await findPriceComparisonsByRestaurant(restaurantId);
    if (mongoComparisons.length > 0 || process.env.NODE_ENV === "production") {
      return mongoComparisons;
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getPublicSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("price_comparisons")
          .select("*")
          .eq("restaurant_id", restaurantId)
          .order("item_name", { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          // Group rows by dish/item name
          const grouped = new Map<string, PriceRow[]>();
          const descriptions = new Map<string, string | undefined>();
          const servingSizes = new Map<string, string>();

          for (const item of data as DbPriceComparison[]) {
            const key = item.item_name;
            if (!grouped.has(key)) {
              grouped.set(key, []);
              descriptions.set(key, item.description || undefined);
              servingSizes.set(key, item.serving_size || "Standard");
            }
            grouped.get(key)!.push(mapDbPriceComparisonToRow(item));
          }

          const results: DishPriceComparison[] = [];
          for (const [itemName, rows] of grouped.entries()) {
            results.push({
              itemName,
              servingSize: servingSizes.get(itemName) || "Standard",
              description: descriptions.get(itemName),
              rows,
            });
          }
          return results;
        }
      }
    } catch (err) {
      console.warn("[getPriceComparisonsDb] Supabase query failed:", err);
    }
  }

  return dishPriceComparisonsByRestaurant[restaurantId] || [];
}

/**
 * Fetches price breakdown rows for restaurant general meal comparison.
 */
export async function getPriceRowsDb(restaurantId: string): Promise<PriceRow[]> {
  if (isMongoConfigured()) {
    const comparisons = await findPriceComparisonsByRestaurant(restaurantId);
    if (comparisons.length > 0 && comparisons[0].rows.length > 0) {
      return comparisons[0].rows;
    }
    if (process.env.NODE_ENV === "production") {
      return [];
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const comparisons = await getPriceComparisonsDb(restaurantId);
      if (comparisons.length > 0 && comparisons[0].rows.length > 0) {
        return comparisons[0].rows;
      }
    } catch {
      // ignore
    }
  }

  return priceRowsByRestaurant[restaurantId] || [];
}

/**
 * Fetches active deals from database or fallback.
 */
export async function getDealsDb(options: { includeExpired?: boolean } = {}): Promise<Deal[]> {
  if (isMongoConfigured()) {
    const mongoDeals = await findPublicDeals({ includeExpired: options.includeExpired });
    if (mongoDeals.length > 0 || process.env.NODE_ENV === "production") {
      return mongoDeals;
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getPublicSupabaseClient();
      if (supabase) {
        const now = new Date().toISOString();
        const { data, error } = await supabase
          .from("deals")
          .select("*")
          .eq("status", "active")
          .or(`expires_at.is.null,expires_at.gt.${now}`)
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(data) && data.length > 0) {
          return (data as DbDeal[]).map(mapDbDealToModel);
        }
      }
    } catch (err) {
      console.warn("[getDealsDb] Supabase query failed:", err);
    }
  }

  return demoDeals;
}

/**
 * Fetches reviews for a restaurant.
 */
export async function getReviewsDb(restaurantId: string): Promise<Review[]> {
  if (isMongoConfigured()) {
    const mongoReviews = await findReviewsByRestaurant(restaurantId);
    if (mongoReviews.length > 0 || process.env.NODE_ENV === "production") {
      return mongoReviews;
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getPublicSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("reviews")
          .select("*")
          .eq("restaurant_id", restaurantId)
          .order("date", { ascending: false });

        if (!error && Array.isArray(data) && data.length > 0) {
          return data.map((r) => ({
            id: r.id,
            restaurantId: r.restaurant_id,
            author: r.author,
            rating: Number(r.rating),
            text: r.text,
            date: r.date,
          }));
        }
      }
    } catch (err) {
      console.warn("[getReviewsDb] Supabase query failed:", err);
    }
  }

  return demoReviews.filter((r) => r.restaurantId === restaurantId);
}

/**
 * Admin dashboard metrics based on real database records.
 */
export async function getAdminMetrics() {
  if (isMongoConfigured()) {
    try {
      const [all, counts] = await Promise.all([
        getAllAdminRestaurants(),
        getContentCollectionCounts(),
      ]);
      const published = all.filter((r) => r.published && r.active).length;
      const draft = all.filter((r) => !r.published).length;
      const archived = all.filter((r) => !r.active).length;

      return {
        totalRestaurants: all.length,
        publishedRestaurants: published,
        draftRestaurants: draft,
        archivedRestaurants: archived,
        totalMenuItems: counts.menuItemsCount,
        activeDeals: counts.dealsCount,
        expiredDeals: 0,
        isDatabaseConnected: true,
      };
    } catch (err) {
      console.warn("[getAdminMetrics] MongoDB metrics query failed:", err);
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = createAdminClient() || getPublicSupabaseClient();
    if (supabase) {
      const [restRes, menuRes, dealsRes] = await Promise.all([
        supabase.from("restaurants").select("id, status"),
        supabase.from("menu_items").select("id", { count: "exact", head: true }),
        supabase.from("deals").select("id, status, expires_at"),
      ]);

      const restaurants = restRes.data || [];
      const totalRestaurants = restaurants.length;
      const published = restaurants.filter((r) => r.status === "published").length;
      const draft = restaurants.filter((r) => r.status === "draft").length;
      const archived = restaurants.filter((r) => r.status === "archived").length;
      const totalMenuItems = menuRes.count || 0;

      const deals = dealsRes.data || [];
      const now = new Date().getTime();
      let activeDeals = 0;
      let expiredDeals = 0;
      for (const d of deals) {
        if (d.status === "expired" || (d.expires_at && new Date(d.expires_at).getTime() < now)) {
          expiredDeals++;
        } else if (d.status === "active") {
          activeDeals++;
        }
      }

      return {
        totalRestaurants,
        publishedRestaurants: published,
        draftRestaurants: draft,
        archivedRestaurants: archived,
        totalMenuItems,
        activeDeals,
        expiredDeals,
        isDatabaseConnected: true,
      };
    }
  }

  // Demo fallback statistics
  return {
    totalRestaurants: demoRestaurants.length,
    publishedRestaurants: demoRestaurants.length,
    draftRestaurants: 0,
    archivedRestaurants: 0,
    totalMenuItems: demoMenuItems.length,
    activeDeals: demoDeals.length,
    expiredDeals: 0,
    isDatabaseConnected: false,
  };
}
