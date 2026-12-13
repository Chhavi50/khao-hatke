# Development Roadmap (Prioritized)

## Priority 1 — Pre-Production Security & Configuration Fixes
1. **Rotate Exposed Atlas Credentials & Scrub `.env.example`:** Immediately rotate `khao_hatkenew` password in MongoDB Atlas and replace `.env.example` line 1 with placeholders.
2. **Add Security Headers & Tighten Image Domains:** Add `headers()` (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and explicit `images.remotePatterns` in `next.config.mjs`.
3. **Content Management & Real-Data Pipeline (Post-Admin Removal):** The Admin Panel (`/admin`, `/api/admin/*`) was removed in `366c91e`. If internal content management is reintroduced later, build it on validated MongoDB REST endpoints with `getClientIp()`, CSRF checks, and `jti` session revocation.

## Priority 2 — Real Restaurant & Pricing Data Enrichment
1. **Atlas Provisioning:** Connect `MONGODB_URI` to MongoDB Atlas with least-privilege credentials and verify `/api/health`.
2. **Geocode & Enrich Venues:** Add verified `coordinates`, `locality`, `postalCode`, `phoneNumber`, `websiteUri`, and `serviceModes` to real Tricity/Delhi restaurants so Leaflet map pins and GPS distance sorting come alive.
3. **Refresh Pricing & Portions:** Update menu/price rows with current (<90d) verified printed-menu prices + `validUntil` dates, and populate `servingSize` for the remaining 8 `menu_items`.

## Priority 3 — Customer & Admin Completeness
1. **Account Recovery & Verification:** Implement time-limited signed email verification and password reset flows.
2. **Replace Legacy Supabase Fallbacks:** Remove remaining optional Supabase dependencies once a dedicated MongoDB-first data ingestion/media workflow is chosen.
3. **Aggregate Review Sync:** Automatically recalculate `restaurants.rating` and `reviewCount` on review `POST`/`PATCH`/`DELETE`.

## Priority 4 — Performance, Scalability & Monitoring
1. **Database-Side Discovery Filtering & Pagination:** Push remaining JS-side discovery filters/sorting in `discoverPublishedRestaurants()` into a MongoDB Aggregation Pipeline with `$facet` for large (>1,000 restaurant) datasets.
2. **CI/CD & Error Monitoring:** Add GitHub Actions running `tsc --noEmit`, `npm run lint`, `npm run build`, and Playwright/Node test suites on PRs, plus structured error telemetry (e.g., Sentry).
