import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Clock, Star, Phone, Globe, Tag, Utensils, ShoppingBag, Bike } from "lucide-react";
import {
  getMenuItemsDb,
  getReviewsDb,
  getPriceRowsDb,
  getPriceComparisonsDb,
} from "@/lib/db/restaurants";
import { discoverPublishedRestaurants, findPublishedRestaurantByIdOrSlug } from "@/lib/db-restaurants";
import { findPublicDeals } from "@/lib/db-deals";
import { RestaurantGallery } from "@/components/restaurant-gallery";
import { RestaurantActions } from "@/components/restaurant-actions";
import { MenuItemCard } from "@/components/menu-item-card";
import { RestaurantReviewsSection } from "@/components/restaurant-reviews-section";
import { PriceComparison } from "@/components/price-comparison";
import { RestaurantCard } from "@/components/restaurant-card";
import { DataSourceBadge } from "@/components/data-source-badge";
import { formatINR, priceTier } from "@/lib/utils";
import type { MenuCategory, OrderType } from "@/types";

// Force dynamic rendering: Google Place IDs (gp_*) are resolved at request time
// and cannot be statically pre-generated at build. Demo restaurant slugs still work normally.
export const dynamic = "force-dynamic";

const MENU_ORDER: MenuCategory[] = ["Starters", "Main Course", "Pizza", "Burgers", "Beverages", "Desserts"];

const getCachedRestaurant = cache((id: string) => findPublishedRestaurantByIdOrSlug(id));

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const restaurant = await getCachedRestaurant(params.id);
  if (!restaurant) {
    return { title: "Restaurant Not Found | Khao Hatke" };
  }
  return {
    title: `${restaurant.name} (${restaurant.city}) | Khao Hatke`,
    description: restaurant.description,
  };
}

export default async function RestaurantDetailPage({ params }: { params: { id: string } }) {
  const restaurant = await getCachedRestaurant(params.id);
  if (!restaurant) notFound();

  const dealLookupIds = restaurant.slug ? [restaurant.id, restaurant.slug] : [restaurant.id];

  const [menu, restaurantReviews, priceRows, dishComparisons, activeDeals, cityDiscovery] =
    await Promise.all([
      getMenuItemsDb(restaurant.id),
      getReviewsDb(restaurant.id),
      getPriceRowsDb(restaurant.id),
      getPriceComparisonsDb(restaurant.id),
      findPublicDeals({ includeExpired: false, restaurantIds: dealLookupIds }).catch(() => []),
      discoverPublishedRestaurants({ city: restaurant.city, limit: 8 }).catch(() => ({
        restaurants: [],
      })),
    ]);

  const popularDishes = menu.filter((m) => m.popular).length > 0 ? menu.filter((m) => m.popular) : menu.slice(0, 3);
  const similar = cityDiscovery.restaurants
    .filter((r) => r.id !== restaurant.id)
    .slice(0, 4);

  const supportedChannels = new Set<OrderType>();
  if (restaurant.serviceModes?.dineIn) supportedChannels.add("dine-in");
  if (restaurant.serviceModes?.takeaway) supportedChannels.add("takeaway");
  if (restaurant.serviceModes?.delivery) supportedChannels.add("delivery");
  if (restaurant.features?.some((f) => f.toLowerCase() === "dine-in")) supportedChannels.add("dine-in");
  if (restaurant.features?.some((f) => f.toLowerCase() === "delivery")) supportedChannels.add("delivery");
  for (const row of priceRows) {
    if (row.isAvailable !== false) supportedChannels.add(row.orderType);
  }
  for (const dish of dishComparisons) {
    for (const row of dish.rows || []) {
      if (row.isAvailable !== false) supportedChannels.add(row.orderType);
    }
  }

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
              {restaurant.locality ? `, ${restaurant.locality}` : ""}
              {restaurant.city ? `, ${restaurant.city}` : ""}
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
            value: restaurant.coordinates ? "GPS ready" : "Location unlisted",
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

        {/* Supported Dining Channels */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
            Supported Channels:
          </span>
          {supportedChannels.size > 0 ? (
            <>
              {supportedChannels.has("dine-in") && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <Utensils className="h-3 w-3" /> Dine-in
                </span>
              )}
              {supportedChannels.has("takeaway") && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                  <ShoppingBag className="h-3 w-3" /> Takeaway
                </span>
              )}
              {supportedChannels.has("delivery") && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                  <Bike className="h-3 w-3" /> Delivery
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-ink-soft">Channel support not specified</span>
          )}
        </div>
      </section>

      {/* Active Deals from MongoDB */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink">Active deals</h2>
          <Link href="/deals" className="text-xs font-semibold text-chili hover:underline">
            Browse all deals →
          </Link>
        </div>
        {activeDeals.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {activeDeals.map((deal) => {
              const savingsPct =
                deal.originalPrice > 0
                  ? Math.round(((deal.originalPrice - deal.currentPrice) / deal.originalPrice) * 100)
                  : 0;
              return (
                <div
                  key={deal.id}
                  className="rounded-2xl border border-white/10 bg-[#16120E]/85 p-4 backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{deal.title}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {deal.platform}
                        {deal.couponCode ? ` · Code: ${deal.couponCode}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-stone-300">
                      {deal.priceSource === "verified"
                        ? "Verified"
                        : deal.priceSource === "demo_simulated"
                        ? "Demo Simulated"
                        : "Estimated"}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="price-mono text-lg font-bold text-chili">
                      {formatINR(deal.currentPrice)}
                    </span>
                    <span className="price-mono text-xs text-ink-soft line-through">
                      {formatINR(deal.originalPrice)}
                    </span>
                    {savingsPct > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-chili/15 px-2 py-0.5 text-[11px] font-bold text-chili">
                        <Tag className="h-3 w-3" /> {savingsPct}% OFF
                      </span>
                    )}
                  </div>
                  {deal.terms && (
                    <p className="mt-2 text-[11px] text-ink-soft">{deal.terms}</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">
            No active deals are currently published for this restaurant.
          </p>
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

          <RestaurantReviewsSection
            restaurantId={restaurant.id}
            restaurantSlug={restaurant.slug}
            initialReviews={restaurantReviews}
          />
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
