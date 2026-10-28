export type Cuisine =
  | "Cafe"
  | "Pizza"
  | "Burgers"
  | "Chinese"
  | "Indian"
  | "Desserts"
  | "Healthy"
  | "Breakfast"
  | "Italian"
  | "Continental";

export type PerfectFor = "Study" | "Work" | "Date" | "Friends" | "Celebrations" | "Late Night";

export type RestaurantCategory = "Cafe" | "Restaurant" | "Fast Food" | "Bakery" | "Dessert";

export type Feature =
  | "Wifi"
  | "Study Friendly"
  | "Outdoor Seating"
  | "Delivery"
  | "Dine-in"
  | "Cozy";

export interface Offer {
  id: string;
  restaurantId: string;
  platform: string;
  title: string;
  discountLabel: string;
}

export type ListingSource = "google_places" | "curated_demo" | "osm" | "verified_manual";
export type PricingSource = "demo_simulated" | "verified_dine_in" | "partner_feed" | "not_connected";
export type ContentSource = "demo" | "google_reviews" | "user_submitted";

export interface PhotoAttribution {
  name: string;
  uri?: string;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  images: string[];
  city: string;
  address: string;
  category: RestaurantCategory;
  cuisines: Cuisine[];
  tags: PerfectFor[];
  features: Feature[];
  rating: number;
  reviewCount: number;
  priceForTwo: number | null;
  distanceKm?: number | null;
  openNow: boolean;
  openingHours: string;
  isVeg: boolean;
  bestPrice: number | null;
  listedPrice: number | null;
  offer?: string;
  // Provenance & source tracking
  listingSource?: ListingSource;
  pricingSource?: PricingSource;
  reviewsSource?: ContentSource;
  lastUpdated?: string;
  // External metadata (where available)
  coordinates?: { lat: number; lng: number };
  phoneNumber?: string;
  websiteUri?: string;
  googlePlaceId?: string;
  photoAttributions?: PhotoAttribution[];
  businessStatus?: string;
  // Admin & Publishing metadata
  published?: boolean;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
  locality?: string;
  state?: string;
  postalCode?: string;
  contactPhone?: string;
  directionsUrl?: string;
  dietary?: {
    isVeg?: boolean;
    isVegan?: boolean;
    jainFriendly?: boolean;
    halal?: boolean;
  };
  serviceModes?: {
    dineIn?: boolean;
    takeaway?: boolean;
    delivery?: boolean;
  };
  weeklyHours?: Record<string, { open: string; close: string; closed?: boolean }>;
}

export type MenuCategory =
  | "Starters"
  | "Main Course"
  | "Pizza"
  | "Burgers"
  | "Beverages"
  | "Desserts";

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  category: MenuCategory;
  price: number;
  image: string;
  popular?: boolean;
}

export interface Review {
  id: string;
  restaurantId: string;
  author: string;
  rating: number;
  text: string;
  date: string;
}

export type SortKey =
  | "recommended"
  | "best-deal"
  | "lowest-price"
  | "highest-rated"
  | "nearest"
  | "most-popular";

export interface RestaurantFilters {
  categories: RestaurantCategory[];
  cuisines: Cuisine[];
  priceBuckets: string[];
  minRating: number | null;
  maxDistanceKm: number | null;
  openNow: boolean;
  offersOnly: boolean;
  vegOnly: boolean;
  features: Feature[];
  tags?: PerfectFor[];
}

export const emptyFilters: RestaurantFilters = {
  categories: [],
  cuisines: [],
  priceBuckets: [],
  minRating: null,
  maxDistanceKm: null,
  openNow: false,
  offersOnly: false,
  vegOnly: false,
  features: [],
  tags: [],
};

export type OrderType = "dine-in" | "delivery" | "takeaway";

export type PriceVerificationStatus =
  | "verified_menu"
  | "verified_manual"
  | "demo_simulated"
  | "estimated";

export const platformNames = [
  "Direct Dine-In",
  "Direct Takeaway",
  "Direct Online",
  "Platform A",
  "Platform B",
  "Direct",
] as const;
export type PlatformName = (typeof platformNames)[number] | string;

export interface PriceRow {
  platform: string;
  orderType: OrderType;
  servingSize?: string;
  itemPrice: number | null;
  deliveryFee?: number | null;
  platformFee?: number | null;
  packagingFee?: number | null;
  taxes?: number | null;
  discount?: number | null;
  discountCode?: string;
  finalPrice: number | null;
  isAvailable: boolean;
  unavailableReason?: string;
  verificationStatus: PriceVerificationStatus;
  lastUpdated: string;
  sourceNote?: string;
}

export interface DishPriceComparison {
  itemName: string;
  servingSize: string;
  description?: string;
  rows: PriceRow[];
}

export type DealCategoryKey =
  | "all"
  | "food"
  | "cafes"
  | "fast-food"
  | "offers"
  | "biggest-savings"
  | "popular";

export interface Deal {
  id: string;
  restaurantId: string;
  title: string;
  platform: string;
  originalPrice: number;
  currentPrice: number;
  expiresAt: string; // ISO date
}

export const MAX_COMPARE = 3;

/** A saved restaurant for a demo/anonymous user (Phase 6 will tie this to real auth). */
export interface Favorite {
  userId: string;
  restaurantId: string;
  createdAt: string;
}

export interface FavoritesListResponse {
  favorites: Favorite[];
  restaurantIds: string[];
}

export interface FavoriteActionResponse {
  favorite: Favorite;
  restaurantId: string;
}
