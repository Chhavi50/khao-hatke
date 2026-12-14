# Completed, Partially Completed & Not Implemented Features

## A. COMPLETED (Implemented & Verified)
- **MongoDB Core Infrastructure:** Pooled connection, timeouts, error redaction, health endpoint (`/api/health`), indexes across 9 collections.
- **Restaurant Discovery & Search Engine:** MongoDB-backed name/cuisine/area/dish search, combined filters, missing-value-safe sorting, pagination, autocomplete suggestions (`/restaurants`, `/api/restaurants`).
- **Price Comparison & Cost Calculator:** 3-restaurant comparison, transparent breakdown (`subtotal + taxes + packaging + delivery + platform - discount`), unavailable fees never counted as `₹0`, Best Value explanation (`/compare`, `/api/compare`).
- **Custom Dish-to-Dish Comparison:** Searchable dish selector, `Match Similar Dish`, compatible-unit `per 100g/100ml` math, `localStorage` dish persistence revalidated against `/api/compare`.
- **Price Provenance & Freshness Gate:** 90-day freshness check downgrading stale/missing-source records (`Verified` → `Outdated`/`Expired`/`Estimated`/`Indicative`).
- **Deals Module:** Public `/deals` filtering/sorting, expiry/start-date/published/active/archived gating, Admin deal CRUD + soft archival (`archived`, `archivedAt`).
- **Customer Authentication & Profile:** `/signup`, `/login`, `/profile`, `bcryptjs` hashing, `HttpOnly` signed cookies, `rememberMe`, server-side `jti` revocation, double-submit CSRF, atomic rate limiting, Edge `/profile` protection.
- **User-Scoped Favorites & Reviews:** MongoDB-backed favorites and customer reviews with `401` guest gating and `403` cross-user protection.
- **Brand Logo & Mobile Responsive Polish:** Transparent `Khao Hatke` logo in Navbar/Footer, favicon/icon, and `10px` mobile gap between `CompareBar` and `MobileNav` (`390×844` & `375×812`).

## B. PARTIALLY COMPLETED (Exists with Limitations)
- **Leaflet Map & GPS Distance:** Map sync & GPS distance work properly in code, **but** all 9 seeded MongoDB restaurants currently have `coordinates: null`, so 0 map pins render until real coordinates are entered.
- **Admin Panel (Removed in `366c91e`):** Previously existed at `/admin` and `/api/admin/*`; completely removed. `/admin`, `/admin/login`, and `/api/admin/*` now return `404`. Rate limiting used by customer auth was extracted into `lib/rate-limit.ts`.
- **Admin Auth Security:** Functional login/session protection, but lacks CSRF `verifySameOrigin()`, `jti` revocation on logout, and uses leftmost `x-forwarded-for`.
- **Venue & Price Data Freshness:** Seeded data is `curated_demo` from June 2026 (`Outdated`/`Indicative`), and 8 `menu_items` lack `servingSize`.

## C. NOT IMPLEMENTED
- **Password Reset / Forgot Password & Email Verification / Change Flows** for customer accounts.
- **"Logout All Devices" (`tokenVersion`)** global session invalidation.
- **Automatic Restaurant Aggregate Rating Recalculation** when customer reviews are added/edited/deleted.
- **Live Aggregator / Partner Pricing Feeds** (currently modeled/manual only).
- **MongoDB-Native Image Storage / CDN Upload** (independent of Supabase).
- **HTTP Security Headers** (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`) in `next.config.mjs`.
