# Khao Hatke

Find food. Compare deals. Eat better.

## Status: Phases 1–4 complete (Foundation, Homepage, Discovery, Detail)

Next.js 14 (App Router) + TypeScript + Tailwind, a design system, Navbar/
Footer, a full homepage, `/restaurants` (search + filters + sort), and
`/restaurants/[id]` (hero, gallery, menu, price comparison, reviews,
similar restaurants) — all on clearly-labeled mock data. No database, auth,
AI, or maps yet — those come in later phases per the product spec.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## What's here

```
app/                            App Router pages
app/page.tsx                     Homepage
app/restaurants/page.tsx         Discovery: search + filters + sort
app/restaurants/[id]/page.tsx    Restaurant detail (dynamic, server component)
app/restaurants/[id]/not-found.tsx  Custom 404 for invalid restaurant ids
app/layout.tsx                   Root layout, fonts, Navbar/Footer
app/globals.css                  Tailwind base + design tokens

components/                      Navbar, Footer, SearchBar, LocationSelector,
                                  RestaurantCard, RestaurantGrid, CategoryCard,
                                  Rating, DealBadge, FilterPanel, FilterDrawer,
                                  SortDropdown, MenuItemCard, ReviewCard,
                                  PriceComparison, RestaurantGallery,
                                  RestaurantActions
components/ui/                   Low-level primitives (Button)

lib/fonts.ts, lib/utils.ts       Fonts, cn(), formatINR(), priceTier()
lib/data.ts                      Data-access layer (getRestaurants,
                                  getRestaurantById, getMenuItems,
                                  getReviews, getPriceRows,
                                  getSimilarRestaurants) — swap for Supabase
                                  later without touching call sites

services/restaurant-search.ts    Pure filter/search/sort functions + filter
                                  option constants (price buckets, ratings,
                                  distances)

data/restaurants.ts              Demo restaurants, menu items, reviews, and
                                  per-restaurant price rows (NOT real prices)
types/index.ts                   Restaurant, MenuItem, Review, PriceRow,
                                  RestaurantFilters, SortKey, etc.
```

## Design system

- **Colors**: warm paper background (#FBF6EA), near-black ink (#1C1510),
  turmeric gold (#E8A100) as primary accent, chili red (#D6402C) as the
  action/CTA color, curry green (#4B7F52) for savings/success.
- **Type**: Bricolage Grotesque (display), Inter (body), JetBrains Mono
  (prices/numbers — the "price tag" signature).
- **Signature motif**: a "ticket stub" notched-corner shape (`.ticket-stub`
  utility class in `globals.css`) used for the search bar, savings badges,
  and best-deal callouts — echoing a coupon/receipt.

## What's working

- Responsive homepage: hero + search, categories, best-deals grid, trending,
  "Perfect for...", how-it-works.
- `/restaurants`: live client-side search (name, cuisine, category,
  description, menu items, tags), a full filter panel (category, cuisine,
  price bucket, rating, distance, open now, offers, veg, features) as a
  desktop sidebar and a mobile bottom-sheet drawer, a working sort dropdown
  (6 real sort orders), a dynamically-computed result count, and a polished
  empty state with a working "Clear filters" button.
- `/restaurants/[id]`: image gallery with thumbnails, hero with rating/
  price/location/hours, save (local state) / share (Web Share API with
  clipboard fallback) / directions (opens Google Maps search) actions, quick
  info blocks, About with feature tags, popular dishes, full menu grouped by
  category, a `PriceComparison` component that automatically computes and
  highlights the cheapest platform and the savings vs. the next-best option
  (never hardcoded), a reviews section with a rating breakdown and an "AI
  review summary — coming soon" placeholder, and a "You might also like"
  row using real similarity scoring (category + cuisine + price proximity).
- Invalid restaurant IDs render a custom "This place went off the menu"
  state via Next's `notFound()`.
- Full navigation: Homepage → Restaurants → Detail → Similar → Detail, and
  back.

## Known gaps / not yet built

- `/deals`, `/compare`, `/profile` are linked from the nav/footer but not
  yet built.
- Filters live in React state, not URL search params yet (the code is
  structured — a single `RestaurantFilters` object — to make that an easy
  follow-up).
- No Supabase project connected yet (Phase 6) — everything reads through
  `lib/data.ts`, which is the seam to swap in real queries later.
- No AI search/summaries, price history, or real maps/location (Phases 9–11).
- Not tested against a real `next build`/browser — see the note below.

## Verification note

This sandbox has no network access, so `npm install` / `next dev` /
`next build` could not be run here. I did run a TypeScript syntax pass
(`tsc --noEmit`) across every `.ts`/`.tsx` file, which came back clean (no
parse errors, no undefined references) — but that does not catch every
class of runtime or type issue a full `next build` would. Please run
`npm install && npm run dev` locally and let me know if anything breaks.

## Recommended next step (not implemented yet)

Phase 5 proper: promote the price-comparison work into a `/deals` page and
a `/compare` page that can compare 2+ restaurants side-by-side, still off
mock data. Hold off on Supabase, auth, AI, and real maps until Phase 6+ as
planned.
