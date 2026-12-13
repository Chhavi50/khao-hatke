# Deployment Status & Guide

## 1. Current Environment Status
- **Local Environment:** Running Next.js `14.2.5` against **local MongoDB** (`khao_hatke`).
- **Production Hosting:** Not yet deployed. Compatible with **Vercel** or any Node.js 18+/20+ container host supporting Next.js 14 App Router + Edge Middleware.
- **Database Environment:** Local MongoDB (`isAtlas: false` in `.env.local`). MongoDB Atlas cluster is **not yet connected** in `.env.local`.

## 2. Required Environment Variables
| Variable | Required in Production | Purpose |
|---|---|---|
| `MONGODB_URI` | **Yes** | MongoDB connection string (`.env.example` uses safe local placeholder `mongodb://127.0.0.1:27017/khao_hatke`). |
| `MONGODB_DB` | **Yes** | Target database name (e.g., `khao_hatke`). |
| `AUTH_SECRET` | **Yes** | Random secret (`>= 16` chars, `32+` recommended) for signing customer HMAC session cookies (`khao_user_session`). |
| `GOOGLE_PLACES_API_KEY` | Optional | Enables `/api/restaurants/photo` proxy & external directory enrichment. |

> **Note:** `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` were removed from `.env.example` in `92e5915` along with the Admin Panel (`366c91e`). `scripts/seed-mongodb.mjs` is strictly **local-only and demo-data-only** — it refuses `NODE_ENV=production` and any non-`localhost`/`127.0.0.1` URI.

## 3. Pre-Deployment Checklist (Blockers to Resolve First)
1. **Rotate Atlas Password (if previously pushed):** `.env.example` has been sanitized in `92e5915`; if any prior credential was committed to Git history, rotate that database user password in MongoDB Atlas.
2. **Add Security Headers & Restrict `images.remotePatterns`:** Configure `headers()` and explicit image domains in `next.config.mjs`.
3. **Configure MongoDB Atlas Network Access & User:** Create a least-privilege Atlas DB user (`readWrite` on `khao_hatke`), allowlist deployment egress IPs (or VPC peering), and set `MONGODB_URI` in hosting secrets.
4. **Seed Local Development Only:** `node scripts/seed-mongodb.mjs --dry-run` is strictly for local `localhost`/`127.0.0.1` demo data; never run demo seeding against production.
5. **Verify Health Endpoint:** Confirm `GET /api/health` returns `200 { "status": "ok", "database": "connected" }`.
