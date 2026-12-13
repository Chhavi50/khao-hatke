# Teammate Contribution & Git Change Audit

## 1. Git History Summary (Confirmed Commits by Author)
Based on `git log`:
- **Remote Branches:** `origin/main`, `origin/chhavi-api-favorites`, `origin/nandini-main`, `origin/yen-user-search-filter` (+ local `backup-main-5ce5c25`).
- **Confirmed Teammate Commits (`nnandozz`, `yen`, `chhavi50`):**
  - **`2026-08-25` (`yen`, `chhavi50`, `nnandozz`):** Initial favorites API/UI (`aeac615`), search & filter UI (`5c6e951`), PR merges `#1` & `#2`.
  - **`2026-10-27` – `2026-10-29` (`nnandozz`, `yen`, `chhavi50`):** Demo experience (`da5f39a`), discovery UI (`85865c2`), historical admin panel & Supabase scaffolding (`49061ac`, `69c720f`, `369a760`), MongoDB integration (`4ae3f32`, `9765edb`).
  - **`2026-12-02` (`nnandozz` — commits `536d2bb` & `a77e81d`):**
    - Added initial customer auth scaffolding (`lib/user-auth.ts`, `/api/auth/login|signup|logout|me`, `/login`, `components/auth-panel.tsx`, `app/profile/page.tsx`).
    - Added Edge `middleware.ts` (now customer `/profile/:path*` only after Admin Panel removal in `366c91e`), MongoDB-persisted `favorites` (`lib/favorites-store.ts`), MongoDB rate-limiting (`login_attempts` via `lib/rate-limit.ts`), `/api/health`, `app/robots.ts`, `app/sitemap.ts`.
    - Merged `origin/main` in `a77e81d`, and subsequently merged compatible changes from `origin/nandini-main` in **`7fc81fe`** (`.gitignore`, `README.md`, removal of legacy `lib/supabase.ts`, `next-env.d.ts`). Incompatible duplicate Gmail OTP/Vitest additions from `origin/nandini-main` were excluded.
    - **Regression introduced in `a77e81d` (fixed in `92e5915`):** `.env.example` previously contained a non-placeholder `MONGODB_URI`; it has now been sanitized.

## 2. Committed Logical Sequence (Post-`7fc81fe`)
- **`366c91e`:** Removed Admin Panel (`/admin`, `/api/admin/*`, `components/admin/*`, `app/actions/admin.ts`, `lib/admin-auth.ts`), extracted `lib/rate-limit.ts`, updated tests so removed admin routes return `404`.
- **`e3a02e2`:** Customer auth, profile, favorites, reviews, and CSRF security (`lib/user-auth.ts`, `lib/csrf-client.ts`, `lib/db-reviews.ts`, `app/signup/page.tsx`, `app/api/auth/profile/route.ts`, `app/api/reviews/*`, `components/restaurant-reviews-section.tsx`).
- **`2e2accc`:** Shared MongoDB infrastructure & public Deals module (`lib/mongodb.ts`, `lib/db/restaurants.ts`, `lib/db-content.ts`, `lib/db-deals.ts`, `types/index.ts`, `app/api/deals/route.ts`, `app/deals/page.tsx`, `services/deals.ts`, `components/deal-browser.tsx`, `components/deal-card.tsx`).
- **`5faad34`:** Refactored restaurant discovery, search, filters, map & detail pages (including React `cache()` and `0ms` non-search discovery fetch).
- **`9be8a97`:** Upgraded price & custom dish comparison engine with cost calculator (including refactored `app/compare/page.tsx`).
- **`ca44063`:** Brand logo integration, mobile safe-area fixes, homepage production fallback guard, and `image/avif` + `image/webp` optimization.
- **`92e5915`:** Sanitized `.env.example` and removed admin environment variables.

> *Attribution Note:* Git history confirms commits up through `a77e81d` (`nnandozz`, `yen`, `chhavi50`). Uncommitted working-tree changes were authored in local development sessions and should be reviewed via `git diff` before committing.
