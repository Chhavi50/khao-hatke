# Khao Hatke

Find food. Compare deals. Eat better.

A Next.js 14 (App Router) + TypeScript + Tailwind CSS restaurant discovery, deal comparison, and admin management platform backed by **MongoDB Atlas**, **Gmail SMTP OTP authentication**, and optional **Supabase** storage/tables.

---

## Architecture Overview

### Databases & Storage
- **MongoDB Atlas (`lib/mongodb.ts`)**: Primary persistence for:
  - `users` — Verified user accounts, bcrypt password hashes, and `tokenVersion` for session invalidation (unique indexes on `email` and `id`).
  - `otp_verifications` — Hashed 6-digit OTPs for signup and password reset, attempt counters (max 5), resend cooldown timestamps, and a TTL index on `expiresAt` (5-minute expiration).
  - `restaurants` — Published and admin-managed restaurants (`lib/db-restaurants.ts`).
  - `favorites` — Authenticated user favorites (`services/favorites.ts`, unique compound index on `{ userId, restaurantId }`).
  - `deals` — Deal records (`getDealsCollection()`).
- **Supabase (`lib/supabase/*`)**: Optional image upload storage (`POST /api/admin/upload` to `restaurant-images` bucket) and legacy PostgreSQL restaurant/deal actions (`app/actions/admin.ts`).
- **Google Places API / Curated Demo Data (`services/places-provider.ts`)**: External fallback for restaurant search when MongoDB has no matching records.

### Authentication
- **User Auth (`lib/user-auth.ts`, `lib/email.ts`)**:
  - **Sign Up (`/signup`)**: Validates full name, email, and strong password; checks duplicate emails in MongoDB; sends a 6-digit OTP via Gmail SMTP (`nodemailer`); verifies OTP (5-min expiry, max 5 attempts, 60s resend cooldown) before creating and activating the user in `users`.
  - **Sign In (`/signin`)**: Verifies bcrypt password hash against MongoDB, supports secure **Remember Me** (30-day vs. 24-hour `HttpOnly`, `SameSite=Lax` signed cookie), and redirects to the intended destination.
  - **Forgot / Reset Password (`/forgot-password`)**: Sends a 6-digit OTP with generic non-enumerating responses, issues a short-lived signed reset token upon OTP verification, updates the bcrypt password hash, increments `tokenVersion` (invalidating all existing sessions), and marks the OTP used.
  - **Route Protection (`middleware.ts` + `app/profile/page.tsx`)**: Unauthenticated requests to `/profile` redirect to `/signin?redirect=/profile`.
- **Admin Auth (`lib/admin-auth.ts`)**: Separate single-admin console at `/admin` using `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `AUTH_SECRET`.

---

## Environment Setup (`.env.local`)

Copy `.env.example` to `.env.local` inside `khao-hatke/`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=khao-hatke

AUTH_SECRET=<random-32-plus-char-hex-secret>

ADMIN_EMAIL=admin@khaohatke.com
ADMIN_PASSWORD_HASH=<bcrypt-hash>

GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Generating `GMAIL_APP_PASSWORD`
1. Enable **2-Step Verification** on your Google Account (`myaccount.google.com/security`).
2. Go to **Security → 2-Step Verification → App passwords**.
3. Create an app password (e.g., `Khao Hatke SMTP`) and paste the 16-character code into `GMAIL_APP_PASSWORD`.

---

## Run Locally

```bash
cd khao-hatke
npm install
npm run dev
```

Open `http://localhost:3000`.

### Useful Scripts

```bash
npm run lint        # ESLint check
npm run build       # Production build
npm run db:test     # Test MongoDB connection
npm run db:seed     # Seed restaurants into MongoDB
npm run admin:hash  # Generate bcrypt hash for ADMIN_PASSWORD_HASH
```
