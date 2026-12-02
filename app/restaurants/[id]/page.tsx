import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Clock, Star, Phone, Globe } from "lucide-react";
import {
  getSimilarRestaurants,
  getRestaurants,
} from "@/lib/data";
import {
  getMenuItemsDb,
  getReviewsDb,
  getPriceRowsDb,
  getPriceComparisonsDb,
} from "@/lib/db/restaurants";
import { getRestaurantByIdOrSlug } from "@/services/places-provider";
import { findPublishedRestaurantByIdOrSlug } from "@/lib/db-restaurants";
import { RestaurantGallery } from "@/components/restaurant-gallery";
import { RestaurantActions } from "@/components/restaurant-actions";
import { MenuItemCard } from "@/components/menu-item-card";
import { ReviewCard } from "@/components/review-card";
import { PriceComparison } from "@/components/price-comparison";
import { RestaurantCard } from "@/components/restaurant-card";
import { DataSourceBadge } from "@/components/data-source-badge";
import { priceTier } from "@/lib/utils";
import type { MenuCategory } from "@/types";

// Force dynamic rendering: Google Place IDs (gp_*) are resolved at request time
// and cannot be statically pre-generated at build. Demo restaurant slugs still work normally.
export const dynamic = "force-dynamic";

const MENU_ORDER: MenuCategory[] = ["Starters", "Main Course", "Pizza", "Burgers", "Beverages", "Desserts"];

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const restaurant = (await findPublishedRestaurantByIdOrSlug(params.id)) ?? (await getRestaurantByIdOrSlug(params.id));
  if (!restaurant) {
    return { title: "Restaurant Not Found | Khao Hatke" };
  }
  return {
    title: `${restaurant.name} (${restaurant.city}) | Khao Hatke`,
    description: restaurant.description,
  };
}

export default async function RestaurantDetailPage({ params }: { params: { id: string } }) {
  const restaurant = (await findPublishedRestaurantByIdOrSlug(params.id)) ?? (await getRestaurantByIdOrSlug(params.id));
  if (!restaurant) notFound();

  const menu = await getMenuItemsDb(restaurant.id);
  const popularDishes = menu.filter((m) => m.popular).length > 0 ? menu.filter((m) => m.popular) : menu.slice(0, 3);
  const restaurantReviews = await getReviewsDb(restaurant.id);
  const priceRows = await getPriceRowsDb(restaurant.id);
  const dishComparisons = await getPriceComparisonsDb(restaurant.id);
  const rawSimilar = getSimilarRestaurants(restaurant.id, 4);
  const similar =
    rawSimilar.length > 0
      ? rawSimilar
      : getRestaurants()
          .filter((r) => r.id !== restaurant.id && r.city.toLowerCase() === restaurant.city.toLowerCase())
          .slice(0, 4);

  const menuByCategory = MENU_ORDER.map((cat) => ({
    category: cat,
    items: menu.filter((m) => m.category === cat),
  })).filter((group) => group.items.length > 0);

  const comparedDishNames = new Set(dishComparisons.map((d) => d.itemName.trim().toLowerCase()));
  const flagshipItemName = popularDishes[0]?.name ?? "Best-selling item";

  const avgRating = restaurant.rating;
  const ratingBuckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: restaurantReviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  const isDemo = restaurant.listingSource !== "google_places";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/restaurants" className="text-sm font-medium text-ink-soft hover:text-ink">
        ← Back to restaurants
      </Link>

      <div className="mt-4">
        <RestaurantGallery images={restaurant.images} name={restaurant.name} />
        {restaurant.photoAttributions && restaurant.photoAttributions.length > 0 && (
          <p className="mt-2 text-[11px] text-ink-soft">
            Photos courtesy of:{" "}
            {restaurant.photoAttributions.map((a, i) => (
              <span key={a.name}>
                {i > 0 ? ", " : ""}
                {a.uri ? (
                  <a href={a.uri} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {a.name}
                  </a>
                ) : (
                  a.name
                )}
              </span>
            ))}{" "}
            • via Google Places
          </p>
        )}
      </div>

      {/* Hero header */}
      <div className="mt-6 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {restaurant.name}
            </h1>
            <DataSourceBadge source={restaurant.listingSource} />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            {restaurant.rating > 0 && (
              <span className="flex items-center gap-1 rounded-md bg-curry-500 px-1.5 py-0.5 text-xs font-bold text-paper">
                {restaurant.rating.toFixed(1)}
                <Star className="h-3 w-3 fill-paper" strokeWidth={0} />
              </span>
            )}
            <span>
              {restaurant.reviewCount.toLocaleString("en-IN")}{" "}
              {restaurant.listingSource === "google_places"
                ? "public Google ratings"
                : isDemo
                ? "reviews (sample)"
                : "reviews"}
            </span>
            <span>·</span>
            <span>{restaurant.cuisines.join(" · ")}</span>
            <span>·</span>
            <span>{priceTier(restaurant.priceForTwo)}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {restaurant.address}
              {typeof restaurant.distanceKm === "number" && restaurant.distanceKm > 0
                ? ` · ${restaurant.distanceKm.toFixed(1)} km away`
                : ""}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {restaurant.openNow ? (
                <span className="font-medium text-curry-600">Open now</span>
              ) : (
                <span className="font-medium text-chili">Closed now</span>
              )}{" "}
              · {restaurant.openingHours}
            </span>
          </div>

          {/* Contact & Website if provided by directory */}
          {(restaurant.phoneNumber || restaurant.websiteUri) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-medium text-ink-soft">
              {restaurant.phoneNumber && (
                <a
                  href={`tel:${restaurant.phoneNumber}`}
                  className="flex items-center gap-1 text-ink hover:text-chili"
                >
                  <Phone className="h-3.5 w-3.5 text-chili" />
                  {restaurant.phoneNumber}
                </a>
              )}
              {restaurant.websiteUri && (
                <a
                  href={restaurant.websiteUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-ink hover:text-chili underline"
                >
                  <Globe className="h-3.5 w-3.5 text-chili" />
                  Official Website ↗
                </a>
              )}
            </div>
          )}
        </div>

        <RestaurantActions
          restaurantId={restaurant.id}
          name={restaurant.name}
          address={`${restaurant.address}, ${restaurant.city}`}
        />
      </div>

      {/* Quick info blocks */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Rating", value: restaurant.rating > 0 ? `⭐ ${restaurant.rating.toFixed(1)}` : "Unrated" },
          {
            label: "Price",
            value: priceTier(restaurant.priceForTwo),
            note:
              // Clarify when priceForTwo is a Google tier estimate vs. exact known price
              restaurant.listingSource === "google_places" && restaurant.priceForTwo !== null
                ? "price tier"
                : undefined,
          },
          { label: "Cuisine", value: restaurant.cuisines.join(" • ") },
          {
            label: "Distance",
            value:
              typeof restaurant.distanceKm === "number" && restaurant.distanceKm > 0
                ? `${restaurant.distanceKm.toFixed(1)} km`
                : "Location based",
          },
          { label: "Hours", value: restaurant.openNow ? "Open now" : "Closed" },
        ].map((block) => (
          <div key={block.label} className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/80 p-3.5 text-center backdrop-blur-md shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">{block.label}</p>
            <p className="mt-1 truncate text-sm font-bold text-ink">{block.value}</p>
            {"note" in block && block.note && (
              <p className="text-[9px] text-ink-soft/60 mt-0.5">{block.note}</p>
            )}
          </div>
        ))}
      </div>

      {/* Google Maps link (when we have a verified Place ID from Google) */}
      {restaurant.googlePlaceId && (
        <div className="mt-3">
          <a
            href={`https://www.google.com/maps/place/?q=place_id:${restaurant.googlePlaceId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 hover:underline"
          >
            <span>📍</span> View on Google Maps ↗
          </a>
        </div>
      )}

      {/* About */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">About this place</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-soft">{restaurant.description}</p>
        {restaurant.features.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {restaurant.features.map((f) => (
              <span
                key={f}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-ink-soft"
              >
                {f}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Popular dishes */}
      {popularDishes.length > 0 ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">What people order</h2>
            {isDemo && (
              <span className="text-[11px] font-medium text-ink-soft">
                Demo Menu Preview • Sample Dishes
              </span>
            )}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {popularDishes.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                hasPriceComparison={comparedDishNames.has(item.name.trim().toLowerCase())}
              />
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-10 rounded-3xl border border-dashed border-white/15 bg-[#16120E]/80 p-6 backdrop-blur-md shadow-card">
          <h2 className="font-display text-lg font-bold text-ink">Menu &amp; Ordering</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Live menu items and delivery pricing for this directory entry are not yet connected. Khao Hatke does not fabricate real-time prices.
          </p>
        </section>
      )}

      {/* Menu */}
      {menuByCategory.length > 0 && (
        <section className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">Menu</h2>
            {isDemo && (
              <span className="rounded-full bg-paper-dim px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                Demonstration Preview
              </span>
            )}
          </div>
          <div className="mt-4 space-y-8">
            {menuByCategory.map((group) => (
              <div key={group.category}>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-soft">
                  {group.category}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      hasPriceComparison={comparedDishNames.has(item.name.trim().toLowerCase())}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Price comparison */}
      <section id="price-comparison" className="mt-10 scroll-mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink">Compare prices</h2>
          <span className="text-xs text-ink-soft">
            Dine-in vs. Delivery cost breakdown
          </span>
        </div>
        <div className="mt-4">
          <PriceComparison
            itemName={flagshipItemName}
            rows={priceRows}
            dishes={dishComparisons}
            restaurantName={restaurant.name}
            restaurantId={restaurant.id}
          />
        </div>
      </section>

      {/* Reviews */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink">Reviews</h2>
          {restaurant.listingSource === "google_places" ? (
            <span className="text-[11px] font-medium text-sky-800">
              Public Google Places Ratings • Unverified by Khao Hatke
            </span>
          ) : isDemo ? (
            <span className="text-[11px] font-medium text-ink-soft">
              Sample Demonstration Reviews
            </span>
          ) : null}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
          <div className="glass-card rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-md">
            <p className="price-mono text-4xl font-extrabold text-ink">{avgRating > 0 ? avgRating.toFixed(1) : "—"}</p>
            <div className="mt-1 flex items-center gap-1 text-amber-400">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${i < Math.round(avgRating) ? "fill-amber-400" : "fill-white/15"}`}
                  strokeWidth={0}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-soft">
              {restaurant.reviewCount.toLocaleString("en-IN")}{" "}
              {restaurant.listingSource === "google_places" ? "public Google ratings" : "ratings"}
            </p>

            {restaurantReviews.length > 0 && (
              <div className="mt-4 space-y-1.5">
                {ratingBuckets.map((b) => (
                  <div key={b.star} className="flex items-center gap-2 text-xs text-ink-soft">
                    <span className="w-3">{b.star}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{
                          width: `${restaurantReviews.length ? (b.count / restaurantReviews.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 rounded-xl border border-dashed border-white/15 bg-white/5 p-3.5">
              <p className="text-xs font-bold text-ink">
                {restaurant.listingSource === "google_places"
                  ? "Google Places Ratings"
                  : isDemo
                  ? "Demonstration Sample"
                  : "Verified Reviews"}
              </p>
              <p className="mt-1 text-[11px] text-ink-soft leading-relaxed">
                {restaurant.listingSource === "google_places"
                  ? "Rating and review totals are sourced directly from public Google Places directory data."
                  : isDemo
                  ? "Reviews shown above are sample demonstration entries for interface testing."
                  : "Khao Hatke only displays verified user reviews where authorized."}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {restaurantReviews.length > 0 ? (
              restaurantReviews.map((r) => <ReviewCard key={r.id} review={r} />)
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-8 text-center text-sm text-ink-soft">
                <p>No verified customer reviews logged in Khao Hatke for this venue yet.</p>
                <p className="mt-1 text-xs">
                  {restaurant.listingSource === "google_places"
                    ? `Public Google rating: ${restaurant.rating.toFixed(1)} ⭐ based on ${restaurant.reviewCount} user ratings.`
                    : `Total rating: ${restaurant.rating.toFixed(1)} ⭐ based on ${restaurant.reviewCount} ratings.`}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Similar restaurants */}
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">You might also like</h2>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
