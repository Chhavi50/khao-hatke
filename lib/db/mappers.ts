import type {
  Cuisine,
  Deal,
  Feature,
  MenuItem,
  MenuCategory,
  OrderType,
  PerfectFor,
  PriceRow,
  PriceVerificationStatus,
  Restaurant,
  RestaurantCategory,
} from "@/types";

export interface DbRestaurant {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  full_description: string | null;
  address: string;
  city: string;
  locality: string | null;
  state: string | null;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string;
  cuisines: string[];
  tags: string[];
  features: string[];
  price_range: number | null;
  average_rating: number;
  review_count: number;
  opening_hours: string;
  phone: string | null;
  website: string | null;
  primary_image: string;
  gallery_images: string[];
  is_veg: boolean;
  best_price: number | null;
  listed_price: number | null;
  offer_text: string | null;
  featured: boolean;
  status: "draft" | "published" | "archived";
  source_type: "curated" | "admin" | "google_places" | "external";
  google_place_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbMenuItem {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  category_name: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  image_url: string | null;
  is_veg: boolean;
  is_popular: boolean;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbPriceComparison {
  id: string;
  restaurant_id: string;
  menu_item_id: string | null;
  item_name: string;
  serving_size: string;
  description: string | null;
  platform: string;
  order_type: "dine-in" | "delivery" | "takeaway";
  item_price: number | null;
  delivery_fee: number | null;
  platform_fee: number | null;
  packaging_fee: number | null;
  taxes: number | null;
  discount: number | null;
  discount_code: string | null;
  final_price: number | null;
  is_available: boolean;
  unavailable_reason: string | null;
  verification_status: "verified_menu" | "verified_manual" | "demo_simulated" | "estimated";
  data_source_type: "admin_entered" | "verified_partner" | "simulated_demo";
  source_url: string | null;
  source_note: string | null;
  last_updated_at: string;
  created_at: string;
}

export interface DbDeal {
  id: string;
  restaurant_id: string;
  title: string;
  description: string | null;
  platform: string;
  discount_type: "flat" | "percentage" | "bogo" | "custom";
  discount_value: number | null;
  original_price: number | null;
  current_price: number | null;
  coupon_code: string | null;
  valid_from: string;
  expires_at: string | null;
  status: "active" | "inactive" | "expired";
  terms: string | null;
  created_at: string;
  updated_at: string;
}

export function mapDbRestaurantToModel(db: DbRestaurant): Restaurant {
  const images = Array.isArray(db.gallery_images) && db.gallery_images.length > 0
    ? [db.primary_image, ...db.gallery_images.filter((img) => img !== db.primary_image)]
    : [db.primary_image];

  return {
    id: db.id,
    slug: db.slug,
    name: db.name,
    description: db.short_description || db.full_description || `${db.name} in ${db.city}`,
    image: db.primary_image,
    images,
    city: db.city,
    address: db.address,
    category: (db.category as RestaurantCategory) || "Restaurant",
    cuisines: (db.cuisines || []) as Cuisine[],
    tags: (db.tags || []) as PerfectFor[],
    features: (db.features || []) as Feature[],
    rating: Number(db.average_rating) || 0,
    reviewCount: db.review_count || 0,
    priceForTwo: db.price_range ? Number(db.price_range) : null,
    distanceKm: null,
    openNow: true,
    openingHours: db.opening_hours || "10:00 AM - 11:00 PM",
    isVeg: Boolean(db.is_veg),
    bestPrice: db.best_price ? Number(db.best_price) : null,
    listedPrice: db.listed_price ? Number(db.listed_price) : null,
    offer: db.offer_text || undefined,
    listingSource: db.source_type === "admin" ? "verified_manual" : "curated_demo",
    pricingSource: db.source_type === "admin" ? "verified_dine_in" : "demo_simulated",
    reviewsSource: "demo",
    lastUpdated: db.updated_at,
    coordinates: db.latitude && db.longitude
      ? { lat: Number(db.latitude), lng: Number(db.longitude) }
      : undefined,
    phoneNumber: db.phone || undefined,
    websiteUri: db.website || undefined,
    googlePlaceId: db.google_place_id || undefined,
  };
}

export function mapDbMenuItemToModel(db: DbMenuItem): MenuItem {
  return {
    id: db.id,
    restaurantId: db.restaurant_id,
    name: db.name,
    description: db.description || "",
    category: (db.category_name as MenuCategory) || "Main Course",
    price: Number(db.price) || 0,
    image: db.image_url || "https://images.unsplash.com/photo-1546833999-b9f581a1996d?q=80&w=800&auto=format&fit=crop",
    popular: Boolean(db.is_popular),
  };
}

export function mapDbDealToModel(db: DbDeal): Deal {
  return {
    id: db.id,
    restaurantId: db.restaurant_id,
    title: db.title,
    platform: db.platform || "Direct",
    originalPrice: Number(db.original_price) || 0,
    currentPrice: Number(db.current_price) || 0,
    expiresAt: db.expires_at || new Date(Date.now() + 30 * 86400000).toISOString(),
  };
}

export function mapDbPriceComparisonToRow(db: DbPriceComparison): PriceRow {
  return {
    platform: db.platform,
    orderType: db.order_type as OrderType,
    servingSize: db.serving_size,
    itemPrice: db.item_price !== null ? Number(db.item_price) : null,
    deliveryFee: db.delivery_fee !== null ? Number(db.delivery_fee) : 0,
    platformFee: db.platform_fee !== null ? Number(db.platform_fee) : 0,
    packagingFee: db.packaging_fee !== null ? Number(db.packaging_fee) : 0,
    taxes: db.taxes !== null ? Number(db.taxes) : 0,
    discount: db.discount !== null ? Number(db.discount) : 0,
    discountCode: db.discount_code || undefined,
    finalPrice: db.final_price !== null ? Number(db.final_price) : null,
    isAvailable: Boolean(db.is_available),
    unavailableReason: db.unavailable_reason || undefined,
    verificationStatus: db.verification_status as PriceVerificationStatus,
    lastUpdated: db.last_updated_at || db.created_at,
    sourceNote: db.source_note || (db.data_source_type === "admin_entered" ? "Admin entered price" : undefined),
  };
}
