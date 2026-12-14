# System Architecture

## 1. High-Level Architecture
Khao Hatke follows a **Next.js 14 App Router** full-stack architecture combining Server Components, Client Components, Route Handlers (`app/api/**`), Edge Middleware (`middleware.ts` protecting `/profile/:path*`), and a centralized **MongoDB** persistence layer (`lib/mongodb.ts`). *(The legacy Admin Panel and Server Actions in `app/actions/admin.ts` were removed in commit `366c91e`; `/admin`, `/admin/login`, and `/api/admin/*` return `404`.)*

```mermaid
flowchart TB
    Browser["Browser (Desktop & Mobile UI)"] --> MW["Edge Middleware (middleware.ts)"]
    MW --> Pages["App Router Pages (RSC & Client)"]
    Browser --> API["API Route Handlers (/api/**)"]
    Pages --> DB["MongoDB Data Layer (lib/db-*.ts)"]
    API --> Auth["Auth & Rate Limiting (user-auth.ts / rate-limit.ts)"]
    API --> Services["Domain Services (services/*.ts)"]
    API --> DB
    DB --> Mongo[("MongoDB Database (khao_hatke)")]
    API -.->|"Optional if configured"| Ext["Google Places API / Supabase Storage"]
```

## 2. Frontend Architecture
- **Root Layout (`app/layout.tsx`):** Wraps the app with `CompareProvider` and `FavoritesProvider`, renders `Navbar`, `<main>`, `Footer`, `CompareBottomSpacer`, `CompareBar`, and `MobileNav`.
- **Server vs. Client Split:**
  - Public SSR pages (`app/page.tsx`, `app/restaurants/[id]/page.tsx`, `app/deals/page.tsx`) fetch directly from MongoDB on the server.
  - Interactive discovery (`app/restaurants/page.tsx`), comparison (`app/compare/page.tsx`), auth forms (`components/auth-panel.tsx`), and profile (`app/profile/page.tsx`) are Client Components communicating with `/api/*`.
- **Brand Assets:** Transparent logo (`public/images/khao-hatke-logo.png`) and emblem favicons (`public/favicon.ico`, `public/icon.png`) rendered via `next/image`.

## 3. Backend & API Architecture
- **Route Handlers (`app/api/**`):** All routes set `export const dynamic = "force-dynamic"`.
  - **Public Read APIs:** `/api/health`, `/api/restaurants`, `/api/restaurants/photo`, `/api/deals`, `/api/compare`, `/api/reviews` (`GET`).
  - **Customer Auth & User-Scoped APIs:** `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/profile`, `/api/favorites`, `/api/favorites/[id]`, `/api/reviews` (`POST`), `/api/reviews/[id]` (`PATCH`/`DELETE`).
  - **Removed Admin APIs (`404`):** The Admin Panel and all `/api/admin/*` endpoints were removed in commit `366c91e`.

## 4. Authentication & Authorization Flow
```mermaid
sequenceDiagram
    participant U as User Browser
    participant MW as Edge Middleware
    participant API as API Route
    participant DB as MongoDB

    U->>API: POST /api/auth/login (email, password, rememberMe)
    API->>DB: Check login_attempts (IP + email)
    API->>DB: Find user in users & bcrypt.compare
    API-->>U: Set HttpOnly khao_user_session (role=customer, jti) + khao_csrf_token
    U->>MW: GET /profile (with khao_user_session)
    MW->>MW: Verify HMAC signature, exp, role === "customer"
    MW-->>U: Allow /profile (else 307 -> /login?redirect=/profile)
    U->>API: PATCH /api/auth/profile (X-CSRF-Token + cookie)
    API->>DB: Check revoked_sessions for jti & update users.name
```
- **Customer Session Security:** Customer cookies (`khao_user_session`, `role: "customer"`) are validated in `middleware.ts` (Edge Web Crypto HMAC for `/profile/:path*`) and `lib/user-auth.ts` (with `revoked_sessions` and double-submit CSRF checks). Brute-force rate limiting persists in `login_attempts` via `lib/rate-limit.ts`.

## 5. Database & Connection Architecture
- `lib/mongodb.ts` maintains a cached `MongoClient` promise (`global._mongoClientPromise` in dev, module-level `clientPromise` in prod) with `maxPoolSize: 10`, `minPoolSize: 1`, `serverSelectionTimeoutMS: 8000`, `withTimeout(...)` wrappers, and `sanitizeMongoError(...)` credential redaction.
- Collection indexes are initialized lazily in `getRestaurantsCollection()`, `getUsersCollection()`, `getRevokedSessionsCollection()`, `getFavoritesCollection()`, `getDealsCollection()`, `getReviewsCollection()`, and `getRateLimitCollection()`.
