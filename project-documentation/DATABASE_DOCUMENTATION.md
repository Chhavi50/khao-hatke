# Database Documentation (MongoDB)

## 1. Connection & Database Configuration
- **Driver:** Official `mongodb` Node.js driver (`^7.7.0`) via [lib/mongodb.ts](file:///c:/Users/hp/Downloads/khao-hatke/khao-hatke/lib/mongodb.ts).
- **Environment Variables:** `MONGODB_URI`, `MONGODB_DB` (currently `khao_hatke` on local MongoDB `mongodb://127.0.0.1:27017` — not yet connected to Atlas).
- **Pooling & Timeouts:** `maxPoolSize: 10`, `minPoolSize: 1`, `maxIdleTimeMS: 30000`, `serverSelectionTimeoutMS: 8000`, `connectTimeoutMS: 8000`, `retryWrites: true`, plus `withTimeout()` promise guards.

## 2. Live Collections, Counts & Indexes
Inspected directly on local MongoDB (`khao_hatke`):

| Collection | Live Doc Count | Key Fields | Indexes & Constraints |
|---|---|---|---|
| `restaurants` | `9` | `id`, `slug`, `name`, `description`, `city`, `address`, `locality`, `category`, `cuisines[]`, `tags[]`, `features[]`, `rating`, `reviewCount`, `priceForTwo`, `bestPrice`, `listedPrice`, `offer`, `openNow`, `openingHours`, `isVeg`, `coordinates`, `serviceModes`, `listingSource`, `pricingSource`, `published`, `active`, `createdAt`, `updatedAt` | `id_1` (unique, sparse), `slug_1` (unique, sparse), `city_1`, `category_1`, `cuisines_1`, `published_1_active_1`, `published_1_active_1_rating_-1_createdAt_-1`, `published_1_active_1_priceForTwo_1`, `published_1_active_1_reviewCount_-1`, `name_1_city_1_address_1_locality_1` |
| `menu_items` | `26` | `id`, `restaurantId`, `name`, `description`, `category`, `price`, `image`, `popular`, `servingSize`, `isAvailable`, `ingredients[]`, `lastUpdated` | `id_1` (unique, sparse), `restaurantId_1_category_1`, `name_1` |
| `price_comparisons` | `18` (`72` rows) | `id`, `restaurantId`, `itemName`, `servingSize`, `description`, `rows[]` (`platform`, `orderType`, `itemPrice`, `taxes`, `packagingFee`, `deliveryFee`, `platformFee`, `finalPrice`, `isAvailable`, `verificationStatus`, `lastUpdated`, `sourceNote`) | `restaurantId_1_itemName_1` |
| `deals` | `10` | `id`, `restaurantId`, `title`, `description`, `platform`, `originalPrice`, `currentPrice`, `startsAt`, `expiresAt`, `couponCode`, `terms`, `published`, `active`, `archived`, `archivedAt`, `priceSource` | `id_1` (unique, sparse), `restaurantId_1`, `published_1_active_1_expiresAt_1` |
| `users` | `1` | `id`, `name`, `email` (lowercase normalized), `role`, `passwordHash` (`bcryptjs` 12 rounds), `createdAt`, `updatedAt` | `email_1` (unique), `id_1` (unique) |
| `favorites` | `0` | `userId`, `restaurantId`, `createdAt` | `userId_1_restaurantId_1` (unique), `userId_1_createdAt_-1` |
| `reviews` | `16` | `id`, `restaurantId`, `userId`, `author`, `rating`, `text`, `date`, `createdAt`, `updatedAt` | `id_1` (unique, sparse), `restaurantId_1_date_-1`, `userId_1` |
| `login_attempts` | `0` | `ip` (or scoped key `user_ip:*`, `user_email:*`, `user_signup:*`), `count`, `lockUntil`, `expiresAt` | `ip_1` (unique), `expiresAt_1` (TTL `expireAfterSeconds: 0`) |
| `revoked_sessions` | `5` | `jti`, `expiresAt` | `jti_1` (unique), `expiresAt_1` (TTL `expireAfterSeconds: 0`) |

## 3. Relationships & Ownership
- `menu_items.restaurantId`, `price_comparisons.restaurantId`, `deals.restaurantId`, and `reviews.restaurantId` reference `restaurants.id` (or `slug` fallback for deals/compare).
- `favorites.userId` and `reviews.userId` reference `users.id`. Seeded reviews (`rv101` etc.) have no `userId` and cannot be edited/deleted by customer accounts.

## 4. Real vs. Seeded / Simulated Data & Integrity Findings
- **Restaurants (`9`):** All 9 seeded documents have `listingSource: "curated_demo"`, `pricingSource: "demo_simulated"`, no `coordinates`, no `locality`/`state`/`postalCode`, no `phoneNumber`/`websiteUri`, and no `serviceModes` object. Stored `distanceKm` fields are static seed numbers and are stripped (`null`) by `discoverPublishedRestaurants()` unless live user GPS + coordinates exist.
- **Menu Items (`26`):** `0/26` have `servingSize`, `ingredients`, `isAvailable`, or `lastUpdated` populated directly on `menu_items` (`18` correspond to `price_comparisons` entries; `8` have no `servingSize` anywhere in MongoDB).
- **Price Comparisons (`18` docs / `72` rows):** `36` direct rows (`Direct Dine-In`, `Direct Takeaway`) are dated `2026-06-15` (>90 days old → downgraded to `Outdated` / `indicative` by `resolvePriceProvenance()`). `36` delivery rows (`Platform A/B`) are `demo_simulated` dated `2026-06-20` (`Indicative`).
