# Technology Stack Inventory

Inspecting `package.json`, `next.config.mjs`, `app/`, `lib/`, and `services/` reveals the following stack:

| Technology / Package | Version | Purpose in Khao Hatke | Where Used | Status |
|---|---|---|---|---|
| **Next.js** | `14.2.5` | App Router framework, SSR/CSR, API Route Handlers, Edge Middleware, `next/image` optimization | `app/**`, `middleware.ts`, `next.config.mjs` | **Actively Integrated** |
| **React / React DOM** | `^18.3.1` | UI component rendering & hooks | `app/**`, `components/**` | **Actively Integrated** |
| **TypeScript** | `^5.5.3` | Static type checking across UI, services, APIs, and DB models | Entire codebase (`tsconfig.json`) | **Actively Integrated** |
| **Tailwind CSS** | `^3.4.4` | Dark-mode-first design system, responsive grids, utility styling | `app/globals.css`, `tailwind.config.*`, `components/**` | **Actively Integrated** |
| **MongoDB Node.js Driver** | `^7.7.0` | Primary persistent database driver (`restaurants`, `menu_items`, `price_comparisons`, `deals`, `users`, `favorites`, `reviews`, `login_attempts`, `revoked_sessions`) | `lib/mongodb.ts`, `lib/db-*.ts`, `lib/user-auth.ts`, `lib/rate-limit.ts` | **Actively Integrated (Primary DB)** |
| **bcryptjs** | `^3.0.3` | Password hashing (cost 12) and verification for customer auth | `lib/user-auth.ts` | **Actively Integrated** |
| **Node.js `crypto` (HMAC-SHA256) & Web Crypto** | Built-in | Stateless signed session cookies (`khao_user_session`), `timingSafeEqual`, CSRF tokens, `jti` generation | `lib/user-auth.ts`, `middleware.ts` | **Actively Integrated** |
| **Leaflet** (`leaflet` + `@types/leaflet`) | `^1.9.4` | Interactive OpenStreetMap rendering for restaurant coordinates and user GPS pin | `components/restaurant-map.tsx`, `components/restaurant-map-wrapper.tsx` | **Actively Integrated** |
| **Lucide React** | `^0.400.0` | UI icon library across navigation, cards, filters, forms, and badges | `components/**`, `app/**` | **Actively Integrated** |
| **clsx** / **tailwind-merge** / **class-variance-authority** | `^2.1.1` / `^2.3.0` / `^0.7.0` | Conditional class merging (`cn()` helper) and button variants | `lib/utils.ts`, `components/ui/button.tsx` | **Actively Integrated** |
| **dotenv** | `^18.0.9` | Loading `.env.local` in standalone Node.js seed & test scripts | `scripts/*.mjs` | **Actively Integrated** |
| **@supabase/supabase-js** & **@supabase/ssr** | `^2.118.0` / `^0.12.7` | Legacy/optional secondary database client (only active when Supabase env vars are configured; currently unconfigured locally) | `lib/supabase/*`, `lib/db/restaurants.ts` | **Partially / Legacy Integrated (Unconfigured)** |
| **Google Places API (New)** | External HTTP API | Optional external restaurant & photo lookup (`GOOGLE_PLACES_API_KEY`); disabled locally | `services/places-provider.ts`, `app/api/restaurants/photo/route.ts` | **Installed/Scaffolded (Unconfigured)** |
| **ESLint (`eslint-config-next`)** | `^8.57.0` / `14.2.5` | Linting and Next.js rule enforcement | `npm run lint` | **Actively Integrated** |
