"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { generateSlug } from "@/lib/db/restaurants";
import type { DbRestaurant, DbMenuItem, DbDeal, DbPriceComparison } from "@/lib/db/mappers";

/**
 * Checks if the request is from an authenticated administrator.
 * Verifies the signed admin session cookie first, or Supabase admin role if configured.
 */
async function verifyAdmin(): Promise<{ authorized: boolean; error?: string; userId?: string }> {
  if (await isAuthenticatedAdmin()) {
    return { authorized: true, userId: "admin-session" };
  }

  if (!isSupabaseConfigured()) {
    return { authorized: false, error: "Unauthorized. Admin login required." };
  }

  const supabase = createServerSupabaseClient();
  if (!supabase) {
    return { authorized: false, error: "Database client unavailable." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { authorized: false, error: "You must be logged in to perform this action." };
  }

  // Check role in profiles
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { authorized: false, error: "Access denied. Administrator privileges required." };
  }

  return { authorized: true, userId: user.id };
}

// ----------------------------------------------------------------------------
// Restaurant Actions
// ----------------------------------------------------------------------------

export interface RestaurantInput {
  name: string;
  slug?: string;
  short_description?: string;
  full_description?: string;
  address: string;
  city: string;
  locality?: string;
  state?: string;
  postal_code?: string;
  latitude?: number | null;
  longitude?: number | null;
  category: string;
  cuisines: string[];
  tags: string[];
  features: string[];
  price_range?: number | null;
  opening_hours?: string;
  phone?: string;
  website?: string;
  primary_image: string;
  gallery_images?: string[];
  is_veg?: boolean;
  best_price?: number | null;
  listed_price?: number | null;
  offer_text?: string;
  featured?: boolean;
  status: "draft" | "published" | "archived";
  google_place_id?: string;
}

export async function createRestaurantAction(data: RestaurantInput) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return { success: false, error: auth.error };
  }

  if (!data.name || !data.address || !data.city || !data.primary_image) {
    return { success: false, error: "Name, address, city, and primary image are required." };
  }

  let slug = data.slug ? generateSlug(data.slug) : generateSlug(data.name);
  if (!slug) slug = `restaurant-${Date.now()}`;

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) {
    return {
      success: true,
      message: "Restaurant validated. Connect Supabase credentials in .env.local to persist permanently to PostgreSQL.",
      slug,
    };
  }

  // Ensure slug uniqueness
  const { data: existing } = await client
    .from("restaurants")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (existing) {
    slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const payload: Partial<DbRestaurant> = {
    name: data.name.trim(),
    slug,
    short_description: data.short_description?.trim() || null,
    full_description: data.full_description?.trim() || null,
    address: data.address.trim(),
    city: data.city.trim(),
    locality: data.locality?.trim() || null,
    state: data.state?.trim() || "Punjab / Chandigarh",
    postal_code: data.postal_code?.trim() || null,
    latitude: data.latitude || null,
    longitude: data.longitude || null,
    category: data.category || "Restaurant",
    cuisines: data.cuisines || [],
    tags: data.tags || [],
    features: data.features || [],
    price_range: data.price_range || null,
    average_rating: 0.0,
    review_count: 0,
    opening_hours: data.opening_hours?.trim() || "10:00 AM - 11:00 PM",
    phone: data.phone?.trim() || null,
    website: data.website?.trim() || null,
    primary_image: data.primary_image.trim(),
    gallery_images: data.gallery_images || [],
    is_veg: Boolean(data.is_veg),
    best_price: data.best_price || null,
    listed_price: data.listed_price || null,
    offer_text: data.offer_text?.trim() || null,
    featured: Boolean(data.featured),
    status: data.status || "draft",
    source_type: "admin",
    google_place_id: data.google_place_id?.trim() || null,
  };

  const { data: inserted, error } = await client
    .from("restaurants")
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("[createRestaurantAction] Error inserting:", error);
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/restaurants");
  revalidatePath(`/restaurants/${slug}`);
  revalidatePath("/admin/restaurants");

  return { success: true, restaurant: inserted };
}

export async function updateRestaurantAction(id: string, data: Partial<RestaurantInput>) {
  const auth = await verifyAdmin();
  if (!auth.authorized) {
    return { success: false, error: auth.error };
  }

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) {
    return { success: true, message: "Updated locally. Connect Supabase to persist permanently." };
  }

  const updates: Record<string, unknown> = {
    ...data,
    updated_at: new Date().toISOString(),
  };

  if (data.name && !data.slug) {
    // Keep existing slug unless explicitly edited
    delete updates.slug;
  }

  const { data: updated, error } = await client
    .from("restaurants")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/restaurants");
  if (updated?.slug) revalidatePath(`/restaurants/${updated.slug}`);
  revalidatePath("/admin/restaurants");

  return { success: true, restaurant: updated };
}

export async function toggleRestaurantStatusAction(id: string, status: "draft" | "published" | "archived") {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true };

  const { data, error } = await client
    .from("restaurants")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("slug")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/restaurants");
  if (data?.slug) revalidatePath(`/restaurants/${data.slug}`);
  revalidatePath("/admin/restaurants");

  return { success: true };
}

export async function deleteRestaurantAction(id: string) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true };

  const { error } = await client.from("restaurants").delete().eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/restaurants");
  revalidatePath("/admin/restaurants");

  return { success: true };
}

// ----------------------------------------------------------------------------
// Menu Item Actions
// ----------------------------------------------------------------------------

export interface MenuItemInput {
  restaurant_id: string;
  category_name: string;
  name: string;
  description?: string;
  price: number;
  currency?: string;
  image_url?: string;
  is_veg?: boolean;
  is_popular?: boolean;
  is_available?: boolean;
}

export async function createMenuItemAction(data: MenuItemInput) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  if (!data.restaurant_id || !data.name || typeof data.price !== "number") {
    return { success: false, error: "Restaurant, item name, and price are required." };
  }

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true, message: "Saved in demo mode." };

  const payload: Partial<DbMenuItem> = {
    restaurant_id: data.restaurant_id,
    category_name: data.category_name || "Main Course",
    name: data.name.trim(),
    description: data.description?.trim() || null,
    price: data.price,
    currency: data.currency || "INR",
    image_url: data.image_url?.trim() || null,
    is_veg: Boolean(data.is_veg),
    is_popular: Boolean(data.is_popular),
    is_available: data.is_available !== false,
  };

  const { data: inserted, error } = await client.from("menu_items").insert([payload]).select().single();
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/menu");
  revalidatePath("/restaurants");

  return { success: true, menuItem: inserted };
}

export async function updateMenuItemAction(id: string, data: Partial<MenuItemInput>) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true };

  const { error } = await client
    .from("menu_items")
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/menu");
  return { success: true };
}

export async function deleteMenuItemAction(id: string) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true };

  const { error } = await client.from("menu_items").delete().eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/menu");
  return { success: true };
}

// ----------------------------------------------------------------------------
// Deals Actions
// ----------------------------------------------------------------------------

export interface DealInput {
  restaurant_id: string;
  title: string;
  description?: string;
  platform?: string;
  discount_type?: "flat" | "percentage" | "bogo" | "custom";
  discount_value?: number;
  original_price?: number;
  current_price?: number;
  coupon_code?: string;
  expires_at?: string;
  status?: "active" | "inactive" | "expired";
  terms?: string;
}

export async function createDealAction(data: DealInput) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  if (!data.restaurant_id || !data.title) {
    return { success: false, error: "Restaurant and deal title are required." };
  }

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true, message: "Saved in demo mode." };

  const payload: Partial<DbDeal> = {
    restaurant_id: data.restaurant_id,
    title: data.title.trim(),
    description: data.description?.trim() || null,
    platform: data.platform || "Direct",
    discount_type: data.discount_type || "flat",
    discount_value: data.discount_value || null,
    original_price: data.original_price || null,
    current_price: data.current_price || null,
    coupon_code: data.coupon_code?.trim() || null,
    expires_at: data.expires_at || null,
    status: data.status || "active",
    terms: data.terms?.trim() || null,
  };

  const { data: inserted, error } = await client.from("deals").insert([payload]).select().single();
  if (error) return { success: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/deals");
  revalidatePath("/admin/deals");

  return { success: true, deal: inserted };
}

export async function deleteDealAction(id: string) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true };

  const { error } = await client.from("deals").delete().eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/deals");
  revalidatePath("/admin/deals");
  return { success: true };
}

// ----------------------------------------------------------------------------
// Price Comparison Actions
// ----------------------------------------------------------------------------

export interface PriceComparisonInput {
  restaurant_id: string;
  item_name: string;
  serving_size?: string;
  description?: string;
  platform: string;
  order_type: "dine-in" | "delivery" | "takeaway";
  item_price: number | null;
  delivery_fee?: number;
  platform_fee?: number;
  packaging_fee?: number;
  taxes?: number;
  discount?: number;
  discount_code?: string;
  final_price: number | null;
  verification_status: "verified_menu" | "verified_manual" | "demo_simulated" | "estimated";
  data_source_type: "admin_entered" | "verified_partner" | "simulated_demo";
  source_note?: string;
}

export async function createPriceComparisonAction(data: PriceComparisonInput) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  if (!data.restaurant_id || !data.item_name || !data.platform) {
    return { success: false, error: "Restaurant, item name, and platform are required." };
  }

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true, message: "Saved in demo mode." };

  const payload: Partial<DbPriceComparison> = {
    restaurant_id: data.restaurant_id,
    item_name: data.item_name.trim(),
    serving_size: data.serving_size || "Standard",
    description: data.description?.trim() || null,
    platform: data.platform.trim(),
    order_type: data.order_type || "dine-in",
    item_price: data.item_price,
    delivery_fee: data.delivery_fee || 0,
    platform_fee: data.platform_fee || 0,
    packaging_fee: data.packaging_fee || 0,
    taxes: data.taxes || 0,
    discount: data.discount || 0,
    discount_code: data.discount_code?.trim() || null,
    final_price: data.final_price,
    verification_status: data.verification_status,
    data_source_type: data.data_source_type,
    source_note: data.source_note?.trim() || null,
  };

  const { data: inserted, error } = await client.from("price_comparisons").insert([payload]).select().single();
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/prices");
  revalidatePath("/restaurants");
  return { success: true, priceComparison: inserted };
}

export async function deletePriceComparisonAction(id: string) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return { success: false, error: auth.error };

  const client = createAdminClient() || createServerSupabaseClient();
  if (!client) return { success: true };

  const { error } = await client.from("price_comparisons").delete().eq("id", id);
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/prices");
  return { success: true };
}
