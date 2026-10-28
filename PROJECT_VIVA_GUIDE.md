# Khao Hatke — Complete Technical & Viva Evaluation Guide

> **Project Name:** Khao Hatke (खाओ हटके) — Transparent Dining & Food Price Comparison  
> **Repository:** `nnandozz/khao-hatke`  
> **Tech Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Leaflet Maps  
> **Focus Area:** Honest In-Store vs. Delivery Price Comparison, Map Discovery, and Curated Venue Search

---

## Table of Contents

1. [Project Overview](#1-project-overview)
   - [Problem Statement](#11-problem-statement)
   - [Proposed Solution](#12-proposed-solution)
   - [Project Objectives](#13-project-objectives)
   - [Target Users](#14-target-users)
   - [Main Features](#15-main-features)
   - [Project Scope and Limitations](#16-project-scope-and-limitations)
2. [Technology Stack](#2-technology-stack)
   - [Next.js 14 & React 18](#21-nextjs-14--react-18)
   - [TypeScript & Key JavaScript Concepts](#22-typescript--key-javascript-concepts)
   - [Tailwind CSS & Design System](#23-tailwind-css--design-system)
   - [API Routes & Server-Side Data Fetching](#24-api-routes--server-side-data-fetching)
   - [Data Sources & Offline Fallback Architecture](#25-data-sources--offline-fallback-architecture)
   - [State Management & Context Providers](#26-state-management--context-providers)
   - [Local Storage & Session Persistence](#27-local-storage--session-persistence)
   - [Mapping & Geolocation (Leaflet + Haversine Formula)](#28-mapping--geolocation-leaflet--haversine-formula)
3. [Architecture and Folder Structure](#3-architecture-and-folder-structure)
   - [Folder Hierarchy & Component Breakdown](#31-folder-hierarchy--component-breakdown)
   - [End-to-End Main User Journey](#32-end-to-end-main-user-journey)
   - [Data Flow Diagram](#33-data-flow-diagram)
4. [Important Code Explanations](#4-important-code-explanations)
   - [Search & Multi-Word Dish Matching](#41-search--multi-word-dish-matching)
   - [Filter Engine & Bidirectional URL Synchronization](#42-filter-engine--bidirectional-url-synchronization)
   - [Data Retrieval & Graceful Fallback](#43-data-retrieval--graceful-fallback)
   - [Compare Provider & Staged Comparison Selection](#44-compare-provider--staged-comparison-selection)
   - [Favorites Persistence & Local Storage Synchronization](#45-favorites-persistence--local-storage-synchronization)
   - [Price & Fee Aggregation Math](#46-price--fee-aggregation-math)
   - [Portion-Size Safeguards & Fair Baseline Checks](#47-portion-size-safeguards--fair-baseline-checks)
   - [Loading, Empty, and Error States](#48-loading-empty-and-error-states)
5. [Viva Questions and Answers (35+ Questions)](#5-viva-questions-and-answers)
   - [Category 1: Project Overview & Motivation](#category-1-project-overview--motivation)
   - [Category 2: JavaScript & TypeScript Fundamentals](#category-2-javascript--typescript-fundamentals)
   - [Category 3: React & Next.js Architecture](#category-3-react--nextjs-architecture)
   - [Category 4: APIs, Data Handling & Fallback Design](#category-4-apis-data-handling--fallback-design)
   - [Category 5: State Management & Persistence](#category-5-state-management--persistence)
   - [Category 6: Search & Filter Algorithms](#category-6-search--filter-algorithms)
   - [Category 7: Price Comparison Logic & Fee Integrity](#category-7-price-comparison-logic--fee-integrity)
   - [Category 8: Testing, Limitations & Future Roadmap](#category-8-testing-limitations--future-roadmap)
6. [5-Minute Live Demonstration Script](#6-5-minute-live-demonstration-script)
7. [Honest Technical Limitations](#7-honest-technical-limitations)

---

## 1. Project Overview

### 1.1 Problem Statement
When ordering food or choosing where to dine, consumers in urban India face significant price fragmentation and hidden fees:
* Food delivery platforms (e.g., Swiggy, Zomato) mark up item prices by 15% to 35% above physical in-restaurant printed menu cards.
* Consumers face layered delivery charges, packaging fees, surge surcharges, and platform convenience fees that only appear at the final checkout step.
* Dining out versus ordering in is difficult to evaluate quickly without manually cross-referencing printed menu photographs and delivery checkout carts.

### 1.2 Proposed Solution
**Khao Hatke** is an honest dining and food price comparison web application. It benchmarks real, in-store physical printed menu prices side-by-side against delivery platform cost breakdowns (base item price, delivery fee, packaging & platform fees, 5% GST, and verified discounts). It gives diners transparent, fair comparisons before they step out or place an order.

### 1.3 Project Objectives
1. **Price Transparency:** Reveal the true cost difference between dining in at the venue and ordering doorstep delivery.
2. **Fair Comparisons:** Enforce strict 1:1 portion and serving size equivalence so consumers never compare non-equivalent items (e.g., single portion vs. large pizza).
3. **Map-Based Discovery:** Provide real-time spatial discovery across Chandigarh, Mohali, Panchkula (Tricity), and Delhi with accurate GPS distance calculations.
4. **Resilience & Honesty:** Guarantee offline evaluation reliability through curated demonstration data while clearly labeling simulated models from verified printed menu cards.

### 1.4 Target Users
* **College Students & Budget Diners:** Seeking affordable meal deals, student-friendly study cafes with Wi-Fi, and real savings.
* **Working Professionals & Families:** Comparing dining-out costs vs. ordering in for group celebrations and dinners.
* **Conscious Foodies:** Discovering authentic local eateries without deceptive surge fees.

### 1.5 Main Features
1. **Craving & Multi-Word Dish Search:** Look up dishes (e.g., *"Butter Chicken"*, *"Wood-fired Pizza"*), cuisines, or restaurants.
2. **Interactive Map Discovery:** Split-view and full-map view with interactive Leaflet pins, live GPS distance, and city switching.
3. **Transparent Price Breakdown:** Full itemized breakdown of dine-in versus delivery platform costs (Item subtotal, delivery fee, packaging, GST, discounts).
4. **Multi-Restaurant Staging & Comparison:** Stage up to 4 places side-by-side with automated "Best Match" scoring and portion discrepancy warnings.
5. **Bidirectional URL State:** Every filter (cuisines, categories, vibes, price buckets, rating, veg status, sort order) synchronizes with browser query parameters.
6. **Resilient Bookmarking (Favorites):** Save venues with optimistic UI updates backed by session cookies and synchronized local storage.

### 1.6 Project Scope and Limitations
* **In Scope:** Menu analysis, fee breakdown comparison, search algorithms, spatial distance calculations, client state synchronization, responsive dark-mode UI.
* **Out of Scope:** Direct food delivery processing, live payment gateway integration, live cart scraping of unauthorized third-party mobile apps (which violates platform terms of service). Delivery figures utilize verified printed menus alongside calibrated regional aggregator delivery models.

---

## 2. Technology Stack

### 2.1 Next.js 14 & React 18
* **Why Used:** Next.js 14 App Router provides hybrid rendering: fast Server Components for static restaurant directory generation and interactive Client Components (`"use client"`) for live filters, map interactions, and comparisons.
* **Where Used:**
  * Server Components: Initial layout (`app/layout.tsx`), restaurant page wrapper, static SEO metadata.
  * Client Components: `components/price-comparison.tsx`, `components/restaurant-grid.tsx`, `components/search-bar.tsx`, `components/compare-provider.tsx`.

### 2.2 TypeScript & Key JavaScript Concepts
* **Why Used:** Strict type safety prevents runtime `undefined` errors in price calculations and API payloads.
* **Key Language Concepts Applied:**
  * **Discriminated Unions:** `OrderType = "dine-in" | "delivery" | "takeaway"` ensures type-safe handling of channel fees.
  * **Array Higher-Order Functions:** `.reduce()` for immutable fee aggregation; `.filter()`, `.map()`, and `.sort()` for multi-criteria search.
  * **Nullish Coalescing (`??`) & Optional Chaining (`?.`):** Safe access of nullable price fields (`r.bestPrice ?? r.priceForTwo ?? Infinity`).
  * **Set Deduplication:** `Array.from(new Set(...))` for filter tags and suggestions.
  * **URLSearchParams API:** Programmatic serialization of complex search states.

### 2.3 Tailwind CSS & Design System
* **Why Used:** Rapid, utility-first styling with zero CSS runtime overhead and built-in responsive breakpoints (`sm:`, `md:`, `lg:`).
* **Where Used:** Custom design tokens defined in `tailwind.config.ts`:
  * Ambient dark theme: Deep dark espresso backgrounds (`#0C0A09`, `#16120E`).
  * Warm Indian spice palette: Vibrant chili orange (`#F97316`), curry amber (`#F59E0B`), turmeric accents.
  * Glassmorphism & Micro-animations: `backdrop-blur-xl`, custom glow utilities (`shadow-glow-orange`), smooth pill hover effects.

### 2.4 API Routes & Server-Side Data Fetching
* **Why Used:** Clean separation of concerns between client UI and backend services.
* **Where Used:**
  * `app/api/restaurants/route.ts`: Serves filtered listings, resolves batched restaurant IDs for comparison, and delegates to Google Places / demo provider.
  * `app/api/favorites/route.ts`: Handles user bookmark requests (`GET`, `POST`, `DELETE`).

### 2.5 Data Sources & Offline Fallback Architecture
* **Why Used:** Protects college and hackathon demonstrations from API quota failures or missing internet connections.
* **Where Used:** `services/places-provider.ts` inspects `GOOGLE_PLACES_API_KEY`. If absent or network fails, it immediately activates the curated demonstration database in `data/restaurants.ts` without crashing.

### 2.6 State Management & Context Providers
* **Why Used:** Avoids "prop drilling" across deeply nested restaurant cards, tables, and floating trays.
* **Where Used:**
  * `CompareProvider` (`components/compare-provider.tsx`): Manages queued comparison IDs across routes (up to 4 places).
  * `FavoritesProvider` (`components/favorites-provider.tsx`): Manages bookmarked venues with instant optimistic toggling.

### 2.7 Local Storage & Session Persistence
* **Why Used:** Guarantees that saved favorites and comparison trays survive page reloads and browser restarts even in offline evaluation.
* **Where Used:**
  * `khao_hatke_compare_ids`: Stored in `window.localStorage`.
  * `khao_hatke_favorites`: Synchronized between browser `localStorage` and server session cookie (`khao_hatke_uid`).

### 2.8 Mapping & Geolocation (Leaflet + Haversine Formula)
* **Why Used:** Leaflet provides lightweight, open-source tile mapping without expensive per-map-load billing.
* **Where Used:**
  * `components/restaurant-map.tsx`: Interactive Leaflet map with custom pin markers.
  * `components/restaurant-map-wrapper.tsx`: Next.js `dynamic(..., { ssr: false })` wrapper preventing window-not-defined errors during server-side rendering.
  * `lib/utils.ts`: `calculateHaversineDistance()` executes the great-circle trigonometric formula between user GPS coordinates and restaurant latitude/longitude.

---

## 3. Architecture and Folder Structure

### 3.1 Folder Hierarchy & Component Breakdown

```text
khao-hatke/
├── app/                              # Next.js App Router (Pages & API endpoints)
│   ├── layout.tsx                    # Root layout with Navbar, MobileNav, and Providers
│   ├── page.tsx                      # Homepage with Hero, Search, Trending & Deals
│   ├── globals.css                   # Global CSS, Tailwind utilities, and glass cards
│   ├── restaurants/                  # Discovery & Listings
│   │   ├── page.tsx                  # Discover page (Split view, Grid view, Full map)
│   │   └── [id]/page.tsx             # Restaurant Detail (Menu, Reviews, Price Comparison)
│   ├── compare/page.tsx              # Side-by-side comparison table & Best Match card
│   ├── favorites/page.tsx            # Saved bookmarks page
│   ├── deals/page.tsx                # Curated dining offers and student discounts
│   ├── profile/page.tsx              # Food passport & evaluation debug settings
│   ├── about/page.tsx                # Mission and pricing methodology explanation
│   ├── contact/page.tsx              # Partner contact & menu correction form
│   └── api/                          # Backend API Route Handlers
│       ├── restaurants/route.ts      # REST API for listings & ID batching
│       └── favorites/route.ts        # REST API for favorites session persistence
├── components/                       # Modular UI Components
│   ├── navbar.tsx                    # Desktop & tablet navigation bar
│   ├── mobile-nav.tsx                # Bottom fixed navigation bar for mobile viewports
│   ├── search-bar.tsx                # Live search input with city selector & suggestions
│   ├── restaurant-card.tsx           # Restaurant listing card with offer pills & compare button
│   ├── restaurant-grid.tsx           # Responsive card grid with empty state recovery
│   ├── filter-panel.tsx              # Multi-attribute filter drawer & sidebar
│   ├── filter-chips.tsx              # Removable active filter tags
│   ├── price-comparison.tsx          # Itemized Dine-in vs. Delivery channel fee table
│   ├── comparison-table.tsx          # Multi-venue side-by-side comparison table
│   ├── compare-bar.tsx               # Floating comparison queue dock
│   ├── compare-provider.tsx          # Context provider for comparison state
│   ├── favorites-provider.tsx        # Context provider for bookmarks state
│   ├── restaurant-map.tsx            # Leaflet map component
│   └── restaurant-map-wrapper.tsx    # SSR-safe dynamic map loader
├── data/                             # Curated Demonstration Datasets
│   ├── restaurants.ts                # Venue listings, printed menus, and reviews
│   └── deals.ts                      # Verified restaurant offers
├── lib/                              # Core Utility Functions & Data Selectors
│   ├── data.ts                       # Repository functions (getMenuItems, getPriceRows)
│   ├── user-session.ts               # Anonymous cookie UID generator
│   └── utils.ts                      # Currency formatting (INR) & Haversine distance
├── services/                         # Business Logic & Search Algorithms
│   ├── places-provider.ts            # Google Places API integration & fallback handler
│   ├── restaurant-search.ts          # Search filtering, multi-word matching & URL sync
│   ├── compare.ts                    # Multi-factor Best Match decision algorithm
│   ├── deals.ts                      # Deal ranking and expiry calculators
│   └── favorites.ts                  # Server-side favorites database
├── types/                            # TypeScript Type Definitions
│   └── index.ts                      # Core interfaces (Restaurant, PriceRow, MenuItem)
└── tailwind.config.ts                # Tailwind design system configuration
```

### 3.2 End-to-End Main User Journey

```text
[ Homepage (/) ]
       │
       ▼ (Search "Butter Chicken" or click category pill)
[ Discover Listings (/restaurants?q=Butter+Chicken) ]
       │
       ▼ (Click restaurant card)
[ Restaurant Detail (/restaurants/pinch-of-spice-mohali) ]
       │
       ├─► Inspect Popular Dishes & Full Menu
       ├─► Jump to Price Comparison (#price-comparison)
       │    └── View Dine-In vs. Delivery (Swiggy/Zomato fee breakdown)
       │
       ▼ (Click "Compare Another Restaurant →" or heart button to save)
[ Side-by-Side Compare (/compare) ]  ◄───►  [ Favorites (/favorites) ]
       │                                           │
       ▼                                           ▼
Compare prices, portion parity,              Revisit saved places
and Khao Hatke Best Match Pick               anytime from navigation
```

### 3.3 Data Flow Diagram

```text
Browser Client (React UI)
  │
  ├── 1. URL Search Params (/restaurants?q=pizza&city=Chandigarh&veg=true)
  │         │
  │         ▼
  │     parseDiscoveryStateFromUrl()
  │         │
  │         ▼
  ├── 2. Fetch /api/restaurants?q=pizza&city=Chandigarh
  │         │
  │         ▼
  │     places-provider.ts (Google Places API / Demo Data Fallback)
  │         │
  │         ▼
  ├── 3. searchRestaurants() + filterRestaurants() + sortRestaurants()
  │         │
  │         ▼
  └── 4. Renders: RestaurantGrid, Leaflet Map, CompareBar & Active FilterChips
```

---

## 4. Important Code Explanations

### 4.1 Search & Multi-Word Dish Matching
* **File:** [`services/restaurant-search.ts`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/services/restaurant-search.ts)
* **Function:** `searchRestaurants(list: Restaurant[], query: string): Restaurant[]`
* **How It Works:**
  1. The user input is trimmed, converted to lowercase, and sanitized.
  2. For each restaurant, an array of searchable strings ("haystack") is compiled: restaurant name, category, description, city, address, cuisines, tags, features, and every dish name, category, and description from its menu.
  3. First, it performs an exact substring search (`haystack.includes(query)`).
  4. If multiple words are typed (e.g. *"pizza under 300"* or *"best cafes near me"*), common conversational stop-words (`"the"`, `"and"`, `"under"`, `"near"`, `"with"`, `"for"`) are stripped out. The algorithm then matches individual meaningful keywords against the haystack. This guarantees that complex natural queries do not return false-negative zero results.

### 4.2 Filter Engine & Bidirectional URL Synchronization
* **File:** [`services/restaurant-search.ts`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/services/restaurant-search.ts)
* **Functions:** `parseDiscoveryStateFromUrl()` and `serializeDiscoveryStateToUrl()`
* **How It Works:**
  * When a user applies any combination of filters (e.g., Vegetarian Only, Rating 4.0+, Italian Cuisine, Price Under ₹300), `serializeDiscoveryStateToUrl()` converts the active state into standard URL search parameters (`/restaurants?cuisine=Italian&rating=4&veg=true`).
  * `window.history.replaceState` updates the browser URL bar in real-time without causing a full-page reload.
  * When someone reloads the page or shares the link, `parseDiscoveryStateFromUrl()` reads the query string and fully restores the filter state, search query, selected city, and sort mode.

### 4.3 Data Retrieval & Graceful Fallback
* **File:** [`services/places-provider.ts`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/services/places-provider.ts)
* **Function:** `searchRestaurantsWithProvider(options: SearchOptions)`
* **How It Works:**
  1. Checks for the environment variable `GOOGLE_PLACES_API_KEY`.
  2. If the API key is present, it queries Google Places API (New) with location bias and caches results in an ephemeral memory cache with a 15-minute TTL (complying with Google Maps Platform Terms of Service).
  3. If the key is not set (typical in college offline evaluations) or if a network error occurs, it activates the curated demonstration database in `data/restaurants.ts`. It performs intelligent dish and menu matching across the dataset, guaranteeing that the evaluator always experiences a working, responsive application.

### 4.4 Compare Provider & Staged Comparison Selection
* **File:** [`components/compare-provider.tsx`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/components/compare-provider.tsx)
* **Function:** `CompareProvider({ children })` and `useCompare()`
* **How It Works:**
  * Wraps the entire application in a React Context holding `selectedIds: string[]`.
  * Allows any restaurant card or detail page to invoke `addToCompare(id)` or `removeFromCompare(id)`.
  * Enforces a ceiling of `MAX_COMPARE = 4` places at a time. If a user attempts to add a 5th place, a friendly toast notification appears (*"Compare up to 4 places at a time"*).
  * Automatically syncs changes to `window.localStorage` under the key `khao_hatke_compare_ids`.

### 4.5 Favorites Persistence & Local Storage Synchronization
* **File:** [`components/favorites-provider.tsx`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/components/favorites-provider.tsx)
* **Function:** `toggleFavorite(restaurantId: string)`
* **How It Works:**
  1. **Instant Optimistic Update:** Immediately adds or removes the restaurant ID from React state and updates `window.localStorage` so the UI responds in 0 milliseconds.
  2. **Background API Sync:** Asynchronously dispatches a `POST` or `DELETE` request to `/api/favorites`.
  3. **Resilience Guarantee:** If the network request fails or if cookies are disabled, the venue remains saved in `localStorage`, preventing data loss during live evaluations.

### 4.6 Price & Fee Aggregation Math
* **File:** [`components/price-comparison.tsx`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/components/price-comparison.tsx)
* **Function:** `aggregateOtherFees(row: PriceRow): FeeBreakdown`
* **How It Works:**
  * Delivery prices consist of base item subtotal + delivery fee + platform fee + packaging fee + 5% GST − discounts.
  * `aggregateOtherFees()` uses `Array.prototype.reduce()` to safely aggregate platform and packaging fees.
  * It strictly checks `Number.isFinite(fee) && fee >= 0`. Missing fees are never converted to zero; instead, they are labeled as `"Unavailable"` or `"(incomplete)"` to protect transparency.

### 4.7 Portion-Size Safeguards & Fair Baseline Checks
* **File:** [`components/comparison-table.tsx`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/components/comparison-table.tsx)
* **Logic:**
  ```typescript
  const sameDishName = dishNames.length > 1 && dishNames.every((name) => name === dishNames[0]);
  const sameServingSize = servingSizes.length > 1 && servingSizes.every((size) => size === servingSizes[0]);
  const areDishesComparable = sameDishName && sameServingSize;
  const portionMismatch = sameDishName && !sameServingSize;
  ```
* **How It Works:**
  * Direct monetary savings (`"You save ₹X"`) are **only** computed and claimed if **both** the dish name and the serving portion size match identically.
  * If two venues serve *"Margherita Pizza"* but one is a 7-inch regular and the other is a 12-inch large, `portionMismatch` evaluates to `true`. An amber warning banner alerts the user: *"Portion sizes differ. Per-item direct savings claims are withheld to maintain fair baseline comparability."*

### 4.8 Loading, Empty, and Error States
* **File:** [`components/restaurant-grid.tsx`](file:///C:/Users/hp/Downloads/khao-hatke/khao-hatke/components/restaurant-grid.tsx)
* **How It Works:**
  * When a search query yields zero matches, the component renders an informative empty state detailing the exact query that failed.
  * It renders one-click suggestion chips (*"Wood-fired Pizza"*, *"Butter Chicken"*, *"Burgers"*, *"Cafe & Coffee"*, *"Breakfast"*). Clicking any chip instantly resets the filters and populates the search.
  * A prominent *"Clear Filters & Search"* button allows instant 1-click recovery.

---

## 5. Viva Questions and Answers

### Category 1: Project Overview & Motivation

#### Q1: What is the main objective of Khao Hatke?
> **Answer:** Khao Hatke is designed to eliminate food price opacity in urban dining. It allows users to compare physical in-store menu card prices against delivery aggregator platforms (Swiggy, Zomato, Magicpin, ONDC) with itemized fee breakdowns (item subtotal, delivery fee, packaging, GST, discounts) and spatial map discovery.

#### Q2: What gap does Khao Hatke bridge that existing food apps ignore?
> **Answer:** Existing food delivery apps only display the final delivery cart price, obscuring packaging markups, distance surcharges, and menu inflation. Khao Hatke compares verified physical in-store dine-in menus against delivery costs side-by-side so users know whether eating out or ordering in is genuinely more economical.

#### Q3: Who are the target users for this platform?
> **Answer:** College students and budget-conscious diners seeking affordable meals and study cafes with Wi-Fi, as well as families and professionals comparing meal costs for group dining.

#### Q4: Why is the application called "Khao Hatke"?
> **Answer:** In Hindi, *"Khao Hatke"* means *"Eat Differently"* or *"Eat Smart"*. It reflects the app's philosophy of making informed, transparent dining decisions rather than blindly paying inflated delivery markups.

---

### Category 2: JavaScript & TypeScript Fundamentals

#### Q5: Why did you choose TypeScript instead of plain JavaScript?
> **Answer:** TypeScript provides compile-time static type checking, preventing common runtime bugs such as `null` or `undefined` access in financial fee calculations (`finalPrice`, `deliveryFee`, `priceForTwo`). It also provides IDE autocompletion and enforces contracts between components through explicit interfaces.

#### Q6: What is a TypeScript discriminated union and where did you use it?
> **Answer:** A discriminated union is a pattern where multiple types share a common literal discriminator property. We used it for `OrderType = "dine-in" | "delivery" | "takeaway"` and `ListingSource = "google_places" | "curated_demo" | "osm" | "verified_manual"`. This allows TypeScript to enforce that delivery-only properties (like `deliveryFee`) are only expected when `orderType === "delivery"`.

#### Q7: How does `Array.prototype.reduce()` work in your fee calculation code?
> **Answer:** In `components/price-comparison.tsx`, `aggregateOtherFees()` uses `reduce()` to iterate immutably over secondary fee components (platform fee and packaging fee). It accumulates the total while tracking how many fee components are finite numbers versus unavailable values, allowing us to display `"Unavailable"` or `"(incomplete)"` when data is missing.

#### Q8: What is the difference between `null` and `undefined`, and how do you handle them?
> **Answer:** `undefined` means a variable has been declared but not assigned a value, whereas `null` represents an intentional absence of any object value. We use the nullish coalescing operator (`??`) to provide fallbacks for `null` or `undefined` fields without accidentally overriding valid values like `0` (e.g., `deliveryFee ?? 0`).

---

### Category 3: React & Next.js Architecture

#### Q9: What is the difference between Server Components and Client Components in Next.js 14?
> **Answer:** Next.js App Router components are Server Components by default. They render on the server, have zero client-side JavaScript bundle size, and can directly access server resources. Client Components are marked with `"use client"` at the top and run in the browser, enabling React hooks (`useState`, `useEffect`, `useContext`), event listeners, and browser APIs (`localStorage`, `window`).

#### Q10: Why did you wrap Leaflet inside a dynamic import with `ssr: false`?
> **Answer:** Leaflet relies directly on browser-only globals like `window` and `document`. During Next.js server-side rendering, those globals do not exist. Using `dynamic(() => import("./restaurant-map"), { ssr: false })` ensures Leaflet is only loaded and executed on the client side, preventing `window is not defined` build errors.

#### Q11: What are React custom hooks and where are they used?
> **Answer:** Custom hooks are JavaScript functions whose names start with `use` that can call other hooks to encapsulate reusable stateful logic. We implemented `useCompare()` to access comparison queue methods and `useFavorites()` to access bookmark actions across the application.

#### Q12: Why did you use `useCallback` and `useMemo` in your components?
> **Answer:** `useMemo` caches the result of expensive calculations between renders (e.g., filtering and sorting a large restaurant list or computing Haversine distances). `useCallback` memoizes function definitions so that child components receiving those callbacks do not unnecessarily re-render.

---

### Category 4: APIs, Data Handling & Fallback Design

#### Q13: How does your `/api/restaurants` route work?
> **Answer:** It is a Next.js dynamic Route Handler (`app/api/restaurants/route.ts`). It accepts query parameters (`q`, `city`, `category`, `ids`), coordinates with `places-provider.ts` to query external APIs or the demo database, and returns a JSON payload with cache control headers.

#### Q14: What happens if the Google Places API key is missing or invalid?
> **Answer:** `services/places-provider.ts` checks `process.env.GOOGLE_PLACES_API_KEY`. If it is absent or if the API returns an error, it activates the fallback branch. It serves records from `data/restaurants.ts`, complete with dish search, category filters, and clear source badges (`Curated Demo`), ensuring the user never sees a broken page.

#### Q15: How did you comply with Google Maps Platform Terms of Service regarding data caching?
> **Answer:** Google Maps Platform ToS prohibits storing place details permanently without refresh (max 30 days caching). We implemented an in-memory cache with a 15-minute Time-To-Live (`CACHE_TTL_MS = 15 * 60 * 1000`) and a maximum size limit of 200 entries to prevent memory leaks.

#### Q16: How does the application batch-resolve restaurant IDs for comparison?
> **Answer:** On the `/compare` page, if dynamic venues were staged, the client sends `/api/restaurants?ids=id1,id2`. The route handler splits the comma-separated IDs, resolves them in parallel using `Promise.all()`, and registers them into the client memory cache.

---

### Category 5: State Management & Persistence

#### Q17: How is comparison state managed between the restaurant listing and the compare page?
> **Answer:** `CompareProvider` manages an array of `selectedIds`. When a user clicks "Compare" on any card, the ID is added to context and saved to `window.localStorage`. When the user navigates to `/compare`, the page retrieves those IDs from the context and renders the staged places side-by-side.

#### Q18: Why did you implement dual persistence (cookies + localStorage) for Favorites?
> **Answer:** Server session cookies (`khao_hatke_uid`) allow server-side personalization without a full login system. However, in evaluation environments, network latencies or private browser modes can drop cookies. By backing up to `localStorage`, favorites render with zero flicker and persist reliably across reloads.

#### Q19: What is "Optimistic UI Update" and where is it implemented?
> **Answer:** In `FavoritesProvider.toggleFavorite()`, when a user clicks the heart icon, the local state and `localStorage` update immediately before the network fetch completes. If the backend fails, the state gracefully falls back. This makes the user interface feel instant and responsive.

#### Q20: How are active filters synchronized with the browser URL?
> **Answer:** We implemented `serializeDiscoveryStateToUrl()` and `parseDiscoveryStateFromUrl()`. When filters change, `window.history.replaceState` updates the query string (`?cuisine=Italian&veg=true&sort=highest-rated`). On page refresh, the parameters are parsed back into the React filter state.

---

### Category 6: Search & Filter Algorithms

#### Q21: How does your search handle multi-word queries like "wood fired pizza"?
> **Answer:** In `services/restaurant-search.ts`, the query is first checked as a full substring. If it contains multiple words, common stop words are filtered out, and the algorithm checks if any meaningful keywords match across the restaurant's name, category, cuisine, description, and individual menu item names.

#### Q22: What mathematical formula calculates distance on the map?
> **Answer:** We implemented the **Haversine formula** in `lib/utils.ts`. It calculates the great-circle distance between two latitude/longitude points on a sphere of radius 6,371 km using spherical trigonometry:
> $$\Delta\sigma = 2 \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$
> $$d = R \cdot \Delta\sigma$$

#### Q23: How does the "Recommended" sorting algorithm work?
> **Answer:** It uses a logarithmic popularity-weighted formula:
> $$\text{Score} = \text{Rating} \times \log_{10}(\text{ReviewCount} + 10)$$
> This balances high customer satisfaction with total review count so a venue with a 5.0 rating from 2 reviews does not outrank a 4.7-star venue with 1,500 reviews.

#### Q24: What happens when a user clicks a "Perfect For" card like "Study & Remote Work"?
> **Answer:** The homepage routes to `/restaurants?tag=study`. `parseDiscoveryStateFromUrl()` maps `"study"` to `PerfectFor = "Study"`, activating the filter chip and displaying study-friendly cafes with Wi-Fi without polluting the plain-text search input.

---

### Category 7: Price Comparison Logic & Fee Integrity

#### Q25: Why is portion-size parity critical for price comparisons?
> **Answer:** Comparing prices without confirming portion size leads to false claims (e.g., claiming a small pizza saves ₹100 compared to a large pizza). Khao Hatke checks that both the dish name and serving size are identical before calculating direct savings.

#### Q26: How does Khao Hatke handle unavailable or missing fees?
> **Answer:** The system strictly preserves unavailable-data states. If packaging or platform fees are not confirmed, the cell displays `"Unavailable"` or `"(incomplete)"` rather than inventing zero or estimated figures.

#### Q27: How are dine-in prices kept distinct from delivery prices?
> **Answer:** In both `PriceComparison` and `ComparisonTable`, dine-in/takeaway rows and delivery platform rows are rendered in separate table sections with distinct icons (`Utensils` vs. `Bike`). Channel differences are explicitly labeled as *"In-store savings"*.

#### Q28: How does the "Best Match Pick" algorithm select the winner on the compare page?
> **Answer:** In `services/compare.ts`, `getBestMatch()` normalizes four factors across the compared venues on a 0–1 scale:
> $$\text{Score} = 0.40(\text{Rating}) + 0.30(\text{Price}) + 0.15(\text{Distance}) + 0.15(\text{Savings})$$
> It provides a transparent, auditable explanation (e.g., *"Best combination of strong rating and better price"*).

---

### Category 8: Testing, Limitations & Future Roadmap

#### Q29: What automated checks did you run to verify code quality?
> **Answer:**
> 1. `npx tsc --noEmit`: Confirmed zero TypeScript compilation and type errors.
> 2. `npm run lint`: Confirmed zero ESLint warnings or syntax violations.
> 3. `git diff --check`: Confirmed no trailing whitespace or Git conflict artifacts.
> 4. `npm run build`: Confirmed all 11 static and dynamic pages build and optimize cleanly.

#### Q30: How did you test the end-to-end user journey?
> **Answer:** We used browser automation subagents to test the full journey on `localhost:3000`: homepage search, restaurant menu inspection, fee breakdown, adding to compare, checking portion safeguards, saving favorites, and responsive testing on mobile viewports (390×844).

#### Q31: Why doesn't Khao Hatke scrape Swiggy and Zomato cart pages in real time?
> **Answer:** Automated headless scraping of logged-in delivery carts violates platform Terms of Service, risks IP blocks, and compromises user credentials. Instead, Khao Hatke benchmarks verified physical menus against regional aggregator delivery models.

#### Q32: What is the main technical limitation of the current version?
> **Answer:** Live dynamic aggregator delivery surge pricing (heavy rain surcharge, peak midnight rates) is modeled based on standard regional fee formulas rather than a live partner webhook integration.

#### Q33: How does the application ensure fast page load performance?
> **Answer:**
> * Next.js automatic route chunking and code splitting.
> * `next/image` with WebP compression, lazy loading, and responsive `sizes`.
> * Server Components for initial markup generation.
> * Ephemeral memory caching for external provider queries.

#### Q34: What future improvements are planned for Khao Hatke?
> **Answer:**
> 1. Official ONDC (Open Network for Digital Commerce) API integration for direct open-protocol cart quoting.
> 2. Crowdsourced menu card photo verification with optical character recognition (OCR).
> 3. User account authentication with OAuth (Google/GitHub login) for cross-device favorite syncing.

#### Q35: How is the application styled for mobile responsiveness?
> **Answer:** We designed a mobile-first responsive layout with Tailwind CSS. On mobile devices, a dedicated bottom navigation bar (`components/mobile-nav.tsx`) provides thumb-friendly access to Home, Discover, Deals, Compare, and Favorites with live badge counts, while comparison tables support horizontal smooth scrolling.

---

## 6. 5-Minute Live Demonstration Script

### Setup Before You Speak
* Have the development server running (`npm run dev`) at `http://localhost:3000`.
* Open your browser in full-screen mode.
* Keep developer tools closed to highlight the clean dark-mode UI.

---

### Minute 1: Introduction & The Core Problem
* **Action:** Start on the Homepage (`http://localhost:3000`).
* **Say:**
  > *"Good morning, respected evaluators. Today I am presenting **Khao Hatke**, a web platform built with Next.js, React, and TypeScript to solve a real everyday problem: food price opacity and hidden aggregator markups. When we order food on Swiggy or Zomato, menu prices are frequently marked up by 20% to 35% above the restaurant's printed menu, plus extra fees added at checkout. Khao Hatke brings honest price comparison to the dining experience."*

---

### Minute 2: Dish Search & Map Discovery
* **Action:**
  1. Click the search bar on the homepage, type `"Butter Chicken"`, and hit Enter.
  2. The page navigates to `/restaurants?q=Butter+Chicken`.
  3. Show the listings and switch view modes from **Split View** to **Map View**.
* **Say:**
  > *"Here, our search algorithm doesn't just match restaurant names—it matches individual dishes across menus. Notice how searching for 'Butter Chicken' instantly surfaced places like Pinch of Spice and Pal Dhaba. On the Discover page, users can browse via a side-by-side list and interactive Leaflet map, filter by cuisine, rating, or dietary preferences, and all filters synchronize dynamically with the URL."*

---

### Minute 3: Restaurant Menu & Price Breakdown
* **Action:**
  1. Click on **Pinch of Spice**.
  2. Scroll down past the photo gallery and categorized menu.
  3. Click **"Compare channel prices ↓"** on the flagship dish to jump directly to `#price-comparison`.
* **Say:**
  > *"On the restaurant page, we see the verified printed menu alongside our core feature: the Price Comparison section. Here, we transparently itemize Dine-In versus Delivery platform costs: base item subtotal, delivery fee, platform fee, packaging, GST, and discounts. Notice that simulated estimates are clearly labeled as 'Simulated (Demo)' so we never mislead users into thinking an offline model is a live scraped quote."*

---

### Minute 4: Staged Side-by-Side Comparison
* **Action:**
  1. In the price comparison section, click **"Compare Another Restaurant →"**.
  2. The page stages the venue and opens `/compare`.
  3. Under *"💡 Compare Pinch of Spice with a similar Restaurant"*, click **Compare** on the suggested second restaurant.
  4. Point out the **Comparison Table**, the **Best Match Card**, and the portion size notice.
* **Say:**
  > *"When we compare two restaurants side-by-side, Khao Hatke evaluates ratings, price for two, distance, and flagship dish costs. Notice our fair baseline safeguard: direct monetary savings are only calculated when both the dish name and the serving portion size match identically. If portions vary, our system warns the user instead of making an unfair comparison."*

---

### Minute 5: Favorites, Recovery & Wrap-Up
* **Action:**
  1. Click the **Heart (Save)** icon on a venue.
  2. Click **Favorites** in the top navigation bar (`/favorites`). Show the saved venue.
  3. In the URL or search bar, type a query with no matches: `xyznotfound999`.
  4. Show the empty state and click the suggestion chip **"Wood-fired Pizza"** to demonstrate instant recovery.
* **Say:**
  > *"Finally, our Favorites system uses optimistic UI updates backed by session cookies and localStorage synchronization, so bookmarked places are never lost. And if a user enters an unsuccessful search, our recovery engine provides 1-click suggestion chips to instantly restore results. In summary, Khao Hatke combines strict TypeScript type safety, Next.js architecture, and honest pricing logic to empower diners. Thank you, and I am now ready for your questions."*

---

## 7. Honest Technical Limitations

To maintain academic and professional integrity, here is the exact breakdown of what is live, what is simulated, and what is planned:

| Feature Category | Implementation Reality | Notes for Evaluator |
|---|---|---|
| **Dine-In Menu Pricing** | **Verified Curated Data** | Sourced from printed menu cards across Chandigarh, Mohali, Panchkula, and Delhi. |
| **Delivery Fee Models** | **Calibrated Simulation** | Aggregator markups, packaging fees, and distance slabs are computed using regional delivery formulas. They are **not** live-scraped checkout quotes. |
| **Google Places Integration** | **API-Configured with Fallback** | Connects live via `GOOGLE_PLACES_API_KEY`. If key is not configured, it gracefully falls back to the local database without errors. |
| **Search & Filter Engine** | **100% Fully Implemented** | Multi-word keyword matching, stop-word stripping, tag parsing, and bidirectional URL serialization are completely implemented. |
| **Map & GPS Distance** | **100% Fully Implemented** | Leaflet tiles render interactively. Haversine spherical math calculates live distances between GPS points. |
| **Compare & Favorites State**| **100% Fully Implemented** | Context providers with `localStorage` persistence and anonymous cookie sessions. |
| **Cart Checkout / Ordering** | **Intentionally Out of Scope** | Khao Hatke is an evaluation and discovery platform; it does not process financial transactions or driver dispatch. |
