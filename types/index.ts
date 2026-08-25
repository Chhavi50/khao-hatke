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
  priceForTwo: number;
  distanceKm: number;
  openNow: boolean;
  openingHours: string;
  isVeg: boolean;
  bestPrice: number;
  listedPrice: number;
  offer?: string;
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
};

export const platformNames = ["Platform A", "Platform B", "Direct"] as const;
export type PlatformName = (typeof platformNames)[number];

export interface PriceRow {
  platform: PlatformName;
  itemPrice: number;
  deliveryFee: number;
  platformFee: number;
  discount: number;
  finalPrice: number;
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
