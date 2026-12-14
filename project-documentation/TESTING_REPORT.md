# Testing & Quality Assurance Report

## 1. Automated Test Suites Inventory
Located in `scripts/`:
- `scripts/test-customer-auth.mjs`: 13 cases covering signup, bcrypt hash in MongoDB, duplicate email (`409`), invalid email (`400`), weak password & confirmPassword (`400`), login, wrong password (`401` generic), session persistence + profile `PATCH`, logout + server-side `jti` revocation replay check, unauthorized `/profile` (`401`/`307`), User A vs. User B favorites & reviews isolation (`403`), admin route isolation + customer-to-admin token confusion rejection, guest discovery/compare, and double-submit CSRF enforcement (`403` vs `200`).
- `scripts/test-discovery-engine.mjs`: 10 cases covering name, cuisine, and MongoDB dish search, combined filters, missing-value-safe sorting, `distanceKm=null` without GPS/coords, invalid params / `>80` char query (`400`), empty results with no demo fallback, pagination, and MongoDB autocomplete suggestions.
- `scripts/test-compare-engine.mjs`: 9 cases covering cost calculation formula, missing item price (`null`, never `₹0`), unavailable delivery charges, zero/negative price handling, 90-day provenance/freshness gate (`Verified`, `Outdated`, `Expired`, `Estimated`, `Indicative`), live `/api/compare`, Best Value selection, and `/compare` `200 OK`.
- `scripts/test-dish-comparison.mjs`: 8 cases covering identical dish/portion winner, different portion warning, incompatible dish withholding winner, missing price/portion handling, 3-restaurant comparison, unavailable menu items, and invalid IDs.
- Additional scripts in `scripts/`: `test-deals-module.mjs`, `test-deals-edge-cases.mjs`, `test-mongodb-suite.mjs`, `test-crud-persistence.mjs`, `test-db-connection.mjs`, `test-supabase-connection.mjs`.

## 2. Checks Executed in This Session (Verified Results)
| Check / Command | Scope | Result |
|---|---|---|
| `npx tsc --noEmit` | Full TypeScript compilation | **PASS (0 errors)** |
| `npm run lint` | Next.js ESLint (`next lint`) | **PASS (0 warnings or errors)** |
| `npm run build` | Production build (prior to doc generation, after final code edit) | **PASS (`23/23` static pages + Middleware `27.6 kB`)** |
| `node scripts/test-customer-auth.mjs` | Customer auth, revocation, CSRF, isolation | **PASS (13/13)** |
| `node scripts/test-discovery-engine.mjs` | MongoDB discovery, search, filters, pagination | **PASS (10/10)** |
| `node scripts/test-compare-engine.mjs` | Cost calculator, provenance, `/api/compare` | **PASS (9/9)** |
| `node scripts/test-dish-comparison.mjs` | Custom dish comparison fairness & math | **PASS (8/8)** |
| Headless Chromium QA (`390×844`, `375×812`, `1280×800`) | Mobile `CompareBar`/`MobileNav` spacing (`10px` gap), logo integration (`52×48` / `48×44`), `/favicon.ico` (`200`), `0` overflow, `0` console/network errors | **PASS** |

## 3. Untested / Conditional Coverage
- `scripts/test-deals-module.mjs` and `scripts/test-deals-edge-cases.mjs` were not re-run in this documentation pass (verified in earlier deals session).
- Live interactive Chrome DevTools customer auth walkthrough (typing in real user Chrome session) was replaced by API integration tests (`13/13`) + headless Chromium CDP layout/asset QA (`390×844`, `375×812`, `1280×800`).
- Physical iOS/Android hardware notch `env(safe-area-inset-bottom)` rendering is verified by CSS inspection rather than physical device testing.
