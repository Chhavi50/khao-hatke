# API Inventory & Reference

All routes are under `app/api/` with `dynamic = "force-dynamic"`.

## 1. Public & Health Endpoints
| Route | Methods | Auth / Rate Limit | Purpose & Behavior |
|---|---|---|---|
| `/api/health` | `GET` | Public | Pings MongoDB (`{ ping: 1 }`) with timeout; returns `{ status, database }` (`200` / `503`), zero secrets leaked. |
| `/api/restaurants` | `GET` | Public | MongoDB-backed discovery engine (`discoverPublishedRestaurants`), autocomplete (`?suggest=1`), or ID lookup (`?ids=...`). Validates `q <= 80` (`400`). |
| `/api/restaurants/photo` | `GET` | Public | Server-side Google Places photo proxy; allowlists Google CDN redirect hostnames (`ALLOWED_PHOTO_HOSTNAMES`). Returns `404` if `GOOGLE_PLACES_API_KEY` unset. |
| `/api/deals` | `GET` | Public | Returns active, published, non-archived, non-expired, started MongoDB deals joined to published restaurants. |
| `/api/compare` | `GET` | Public | Bundles up to `MAX_COMPARE` (`3`) published restaurants with `menu_items`, `price_comparisons`, and active `deals`. |

## 2. Customer Authentication & Profile Endpoints
| Route | Methods | Auth / Security Controls | Purpose & Behavior |
|---|---|---|---|
| `/api/auth/signup` | `POST` | CSRF/Origin (`verifySameOrigin`), atomic rate limit (`user_signup:<ip>`) | Validates `name`, normalized `email`, strong `password`, `confirmPassword`; hashes with `bcryptjs` (12); inserts into `users` (`409` on duplicate); sets `khao_user_session` + `khao_csrf_token`. |
| `/api/auth/login` | `POST` | CSRF/Origin, atomic rate limit (`user_ip:<ip>` + `user_email:<email>`) | Verifies password hash; generic `401` on failure; supports `rememberMe`; sets `khao_user_session` + `khao_csrf_token`. |
| `/api/auth/logout` | `POST` | CSRF/Origin | Revokes token `jti` in MongoDB `revoked_sessions` (TTL) and clears `khao_user_session`. |
| `/api/auth/me` | `GET` | Cookie (`khao_user_session` + revocation check) | Returns `{ authenticated, user }` (`200`) and attaches `khao_csrf_token` cookie if missing. |
| `/api/auth/profile` | `GET`, `PATCH` | Customer Auth (`401`) + CSRF/Origin on `PATCH` | `GET` returns full profile (`createdAt`); `PATCH` updates `name` only (ignores `email`/`role`) and refreshes token preserving `rememberMe`. |

## 3. User-Scoped Favorites & Reviews Endpoints
| Route | Methods | Auth / Ownership | Purpose & Behavior |
|---|---|---|---|
| `/api/favorites` | `GET`, `POST` | Customer Auth (`401`) + CSRF/Origin on `POST` | Lists or adds favorites scoped strictly to `auth.user.id` in MongoDB `favorites`. |
| `/api/favorites/[id]` | `DELETE` | Customer Auth (`401`) + CSRF/Origin | Deletes `{ userId: auth.user.id, restaurantId: params.id }`; cannot affect other users. |
| `/api/reviews` | `GET`, `POST` | `GET` Public; `POST` Customer Auth (`401`) + CSRF/Origin | `GET ?restaurantId=...` lists restaurant reviews; `POST` validates `rating` (`1..5`) & `text` (`5..1000` chars) and creates review owned by `auth.user.id`. |
| `/api/reviews/[id]` | `PATCH`, `DELETE` | Customer Auth (`401`) + Owner (`403`) + CSRF/Origin | Enforces `existing.userId === auth.user.id`; returns `403 Forbidden` if another user attempts modification. |

## 4. Admin Endpoints
| Route | Methods | Auth / Security Controls | Purpose & Behavior |
|---|---|---|---|
## Removed Admin APIs (Historical)

The Admin Panel and all `/api/admin/*` endpoints were removed in commit `366c91e`. Requests to `/admin`, `/admin/login`, and `/api/admin/*` now return **`404`**.

- Removed endpoints: `/api/admin/auth/{login,logout,me}`, `/api/admin/restaurants`, `/api/admin/restaurants/[id]`, `/api/admin/deals`, `/api/admin/deals/[id]`, `/api/admin/upload`.
