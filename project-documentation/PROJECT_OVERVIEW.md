# Project Overview — Khao Hatke

## 1. What is Khao Hatke?
**Khao Hatke** is a full-stack restaurant discovery, deal aggregation, and transparent food price comparison web application built with **Next.js 14 App Router**, **React 18**, **TypeScript**, **Tailwind CSS**, and **MongoDB**.

Its core focus is helping diners in the **Chandigarh Tricity (Chandigarh, Mohali, Panchkula) & Delhi** region discover restaurants, browse menus and deals, and compare **direct dine-in / takeaway prices** against **delivery aggregator costs** (including item markups, taxes, packaging fees, delivery fees, platform fees, and discounts) side-by-side.

## 2. What Problem Does It Solve?
Food delivery apps frequently display inflated menu item prices alongside separate packaging, platform, and delivery charges—making it difficult for customers to know the real cost difference between ordering online versus dining in or ordering direct takeaway.

Khao Hatke solves this by:
- Breaking down total costs transparently (`itemSubtotal + taxes + packagingFee + deliveryFee + platformFee - discounts`).
- Refusing to count unavailable charges as `₹0` (explicitly listing excluded fees).
- Enforcing **price provenance and freshness** (`Verified`, `Outdated`, `Expired`, `Estimated`, `Indicative`, `Unavailable`) so simulated or stale prices (>90 days old) are never presented as live verified quotes.
- Supporting **custom dish-to-dish comparison** across up to 3 restaurants with standardized unit normalization (`per 100g` / `per 100ml`) only when units are compatible.

## 3. Target Users
- **Customers / Diners:** Students, remote workers, and local diners in Chandigarh, Mohali, Panchkula, and Delhi looking for cafes/restaurants, deals, and transparent meal cost comparisons.
- **Diners & Food Explorers (Primary Users):** Customers discovering restaurants/cafes, comparing prices and deals, saving favorites, and posting reviews. *(An internal Admin Panel previously existed at `/admin` and was removed in commit `366c91e`; `/admin`, `/admin/login`, and `/api/admin/*` return `404`.)*

## 4. Main Objectives
1. **Honest Price Intelligence:** Distinguish verified printed-menu prices from estimated regional averages and simulated delivery models.
2. **MongoDB-Backed Discovery:** Provide fast search (restaurant name, cuisine, area, and dish name), combined filters, sorting without treating missing values as `0`, and Leaflet map discovery using genuine coordinates only.
3. **Secure Customer Authentication:** Maintain HMAC-signed HTTP-only customer sessions (`khao_user_session`), double-submit CSRF protection, `jti` session revocation, persistent rate limiting (`lib/rate-limit.ts`), and strict ownership controls on favorites and reviews.
4. **Production Readiness:** Transition cleanly from local seeded MongoDB + legacy Supabase scaffolding to MongoDB Atlas deployment.

## 5. Current Development Status
- **Architecture & Core Engines:** Implemented and locally verified (Discovery Engine, Price Comparison Engine, Custom Dish Comparison, Deals Module, Customer Auth, Admin Console, Brand Logo Integration).
- **Database State:** Running against **local MongoDB** (`khao_hatke`) with 9 seeded restaurants (`curated_demo`), 26 menu items, 18 price comparisons (72 channel rows dated June 2026), 10 deals, 16 reviews, and 1 existing user.
- **Production Readiness Status:** **Not yet production-deployed.** Remaining blockers include rotating exposed Atlas credentials in `.env.example`, provisioning MongoDB Atlas `MONGODB_URI`, adding HTTP security headers in `next.config.mjs`, and replacing/enriching seeded demo restaurant coordinates and outdated June 2026 price records.
