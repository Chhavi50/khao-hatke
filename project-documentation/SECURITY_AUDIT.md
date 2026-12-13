# Security Audit Summary

Findings below are derived from inspecting the current source code and configuration (read-only).

## Critical (Resolved in Working Tree)
1. **Exposed MongoDB Atlas Credentials in `.env.example` (Sanitized in `92e5915`):**
   - **Location:** `.env.example` line 1 (`MONGODB_URI`).
   - **Status:** Replaced with safe local placeholder `mongodb://127.0.0.1:27017/khao_hatke` and admin variables removed in commit `92e5915`.
   - **Action Required:** If the previous credential was ever pushed to Git history, rotate that database user password in MongoDB Atlas.

## High
1. **Spoofable Leftmost `X-Forwarded-For` in Legacy Admin Login (Removed in `366c91e`):**
   - The Admin Panel, `/api/admin/*`, `lib/admin-auth.ts`, and `khao_admin_session` were removed in commit `366c91e`. Customer rate limiting was extracted to `lib/rate-limit.ts` (`login_attempts`).
2. **Missing HTTP Security Headers:**
   - **Location:** `next.config.mjs`.
   - **Risk:** Missing `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
3. **Overly Permissive Next Image Remote Pattern (`hostname: "**"`):**
   - **Location:** `next.config.mjs`.
   - **Risk:** Allows `/_next/image` optimization proxy to fetch any arbitrary HTTPS host.
4. **Admin Mutation CSRF / Upload Checks (Removed in `366c91e`):**
   - `/api/admin/restaurants/**`, `/api/admin/deals/**`, and `/api/admin/upload/route.ts` were removed and now return `404`.

## Medium
1. **Edge Middleware Cannot Query `revoked_sessions`:**
   - **Location:** `middleware.ts` lines 67–80.
   - **Risk:** Edge runtime validates HMAC + `exp` + `role === "customer"`, while DB revocation (`revoked_sessions`) is enforced in Node.js API routes (`/api/auth/profile`, `/api/auth/me`, `/api/favorites*`, `/api/reviews*`).
2. **Non-Browser Requests Without `khao_csrf_token` Cookie:**
   - **Location:** `lib/user-auth.ts` lines 105–139 (`verifySameOrigin`).
   - **Risk:** Browser sessions carry `khao_csrf_token` and must send matching `X-CSRF-Token`, while cookie-less non-browser API calls are permitted if `Origin`/`Referer` are absent.
3. **Admin Logout (Removed in `366c91e`):**
   - Admin auth and `khao_admin_session` were removed. Customer logout records `jti` in `revoked_sessions`.

## Implemented Security Controls (Verified Working)
- `bcryptjs` password hashing (cost 12) for customers; `passwordHash` omitted from API responses.
- `AUTH_SECRET` mandatory in `NODE_ENV === "production"` (`lib/user-auth.ts`, `middleware.ts`).
- Customer session protection (`role: "customer"` required in `verifyUserSessionToken` & `middleware.ts` for `/profile/:path*`).
- Server-side customer `jti` revocation (`revoked_sessions` TTL collection).
- Atomic MongoDB rate limiting (`lib/rate-limit.ts`, `login_attempts` collection) on customer login and signup.
- Strict ownership checks on `favorites` (`userId`) and `reviews` (`403` on cross-user edit/delete).
