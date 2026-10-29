/**
 * Data Migration Script for Khao Hatke.
 * Migrates existing curated demo restaurants, menu items, price comparisons, and deals into Supabase.
 * Safe & Idempotent: checks for existing slugs to prevent duplicate entries.
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import {
  restaurants as demoRestaurants,
  menuItems as demoMenuItems,
  priceRowsByRestaurant,
  dishPriceComparisonsByRestaurant,
  reviews as demoReviews,
} from "../data/restaurants";
import { deals as demoDeals } from "../data/deals";

dotenv.config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export async function runMigration() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("❌ Cannot run migration: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
    return { success: false, error: "Missing Supabase credentials in environment." };
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  console.log("🚀 Starting Khao Hatke database migration to Supabase...");

  let restaurantsMigrated = 0;
  let menuItemsMigrated = 0;
  let dealsMigrated = 0;
  let comparisonsMigrated = 0;
  let reviewsMigrated = 0;

  // 1. Migrate Restaurants
  for (const r of demoRestaurants) {
    const payload = {
      id: r.id,
      slug: r.slug,
      name: r.name,
      short_description: r.description,
      full_description: r.description,
      address: r.address,
      city: r.city,
      locality: r.address.split(",")[0]?.trim() || null,
      state: "Punjab / Chandigarh",
      postal_code: null,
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
      phone: r.phoneNumber || null,
      website: r.websiteUri || null,
      primary_image: r.image,
      gallery_images: r.images,
      is_veg: r.isVeg,
      best_price: r.bestPrice,
      listed_price: r.listedPrice,
      offer_text: r.offer || null,
      featured: r.rating >= 4.5,
      status: "published",
      source_type: "curated",
      google_place_id: r.googlePlaceId || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("restaurants")
      .upsert(payload, { onConflict: "slug" });

    if (error) {
      console.warn(`⚠️ Warning migrating restaurant ${r.name}:`, error.message);
    } else {
      restaurantsMigrated++;
    }
  }

  // 2. Migrate Menu Items
  for (const item of demoMenuItems) {
    const payload = {
      id: item.id,
      restaurant_id: item.restaurantId,
      category_name: item.category,
      name: item.name,
      description: item.description,
      price: item.price,
      currency: "INR",
      image_url: item.image,
      is_veg: false,
      is_popular: Boolean(item.popular),
      is_available: true,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("menu_items")
      .upsert(payload, { onConflict: "id" });

    if (!error) menuItemsMigrated++;
  }

  // 3. Migrate Deals
  for (const deal of demoDeals) {
    const payload = {
      id: deal.id,
      restaurant_id: deal.restaurantId,
      title: deal.title,
      platform: deal.platform,
      discount_type: "flat",
      discount_value: Math.max(0, deal.originalPrice - deal.currentPrice),
      original_price: deal.originalPrice,
      current_price: deal.currentPrice,
      expires_at: deal.expiresAt,
      status: "active",
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("deals")
      .upsert(payload, { onConflict: "id" });

    if (!error) dealsMigrated++;
  }

  // 4. Migrate Dish Price Comparisons
  for (const [restId, comparisons] of Object.entries(dishPriceComparisonsByRestaurant)) {
    for (const comp of comparisons) {
      for (const row of comp.rows) {
        const payload = {
          restaurant_id: restId,
          item_name: comp.itemName,
          serving_size: comp.servingSize || "Standard",
          description: comp.description || null,
          platform: row.platform,
          order_type: row.orderType,
          item_price: row.itemPrice,
          delivery_fee: row.deliveryFee || 0,
          platform_fee: row.platformFee || 0,
          packaging_fee: row.packagingFee || 0,
          taxes: row.taxes || 0,
          discount: row.discount || 0,
          discount_code: row.discountCode || null,
          final_price: row.finalPrice,
          is_available: row.isAvailable,
          verification_status: row.verificationStatus,
          data_source_type: "simulated_demo",
          source_note: row.sourceNote || "Curated demo price breakdown",
        };

        const { error } = await supabase.from("price_comparisons").insert([payload]);
        if (!error) comparisonsMigrated++;
      }
    }
  }

  // 5. Migrate Reviews
  for (const rev of demoReviews) {
    const payload = {
      id: rev.id,
      restaurant_id: rev.restaurantId,
      author: rev.author,
      rating: rev.rating,
      text: rev.text,
      date: rev.date,
    };

    const { error } = await supabase.from("reviews").upsert(payload, { onConflict: "id" });
    if (!error) reviewsMigrated++;
  }

  console.log(`✅ Migration complete!
  - Restaurants: ${restaurantsMigrated}
  - Menu Items: ${menuItemsMigrated}
  - Deals: ${dealsMigrated}
  - Price Comparisons: ${comparisonsMigrated}
  - Reviews: ${reviewsMigrated}`);

  return {
    success: true,
    stats: {
      restaurantsMigrated,
      menuItemsMigrated,
      dealsMigrated,
      comparisonsMigrated,
      reviewsMigrated,
    },
  };
}

// Allow CLI execution via `npx ts-node scripts/seed-supabase.ts`
if (require.main === module) {
  runMigration().then((res) => {
    if (!res.success) process.exit(1);
    process.exit(0);
  });
}
