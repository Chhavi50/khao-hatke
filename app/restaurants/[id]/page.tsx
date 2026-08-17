import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Clock, Star } from "lucide-react";
import {
  getRestaurantById,
  getMenuItems,
  getPopularDishes,
  getReviews,
  getPriceRows,
  getSimilarRestaurants,
} from "@/lib/data";
import { RestaurantGallery } from "@/components/restaurant-gallery";
import { RestaurantActions } from "@/components/restaurant-actions";
import { MenuItemCard } from "@/components/menu-item-card";
import { ReviewCard } from "@/components/review-card";
import { PriceComparison } from "@/components/price-comparison";
import { RestaurantCard } from "@/components/restaurant-card";
import { priceTier } from "@/lib/utils";
import type { MenuCategory } from "@/types";

const MENU_ORDER: MenuCategory[] = ["Starters", "Main Course", "Pizza", "Burgers", "Beverages", "Desserts"];

export default function RestaurantDetailPage({ params }: { params: { id: string } }) {
  const restaurant = getRestaurantById(params.id);
  if (!restaurant) notFound();

  const menu = getMenuItems(restaurant.id);
  const popularDishes = getPopularDishes(restaurant.id);
  const restaurantReviews = getReviews(restaurant.id);
  const priceRows = getPriceRows(restaurant.id);
  const similar = getSimilarRestaurants(restaurant.id, 4);

  const menuByCategory = MENU_ORDER.map((cat) => ({
    category: cat,
    items: menu.filter((m) => m.category === cat),
  })).filter((group) => group.items.length > 0);

  const flagshipItemName = popularDishes[0]?.name ?? "Best-selling item";

  const avgRating = restaurant.rating;
  const ratingBuckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: restaurantReviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/restaurants" className="text-sm font-medium text-ink-soft hover:text-ink">
        ← Back to restaurants
      </Link>

      <div className="mt-4">
        <RestaurantGallery images={restaurant.images} name={restaurant.name} />
      </div>

      {/* Hero header */}
      <div className="mt-6 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {restaurant.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span className="flex items-center gap-1 rounded-md bg-curry-500 px-1.5 py-0.5 text-xs font-bold text-paper">
              {restaurant.rating.toFixed(1)}
              <Star className="h-3 w-3 fill-paper" strokeWidth={0} />
            </span>
            <span>{restaurant.reviewCount.toLocaleString("en-IN")} reviews</span>
            <span>·</span>
            <span>{restaurant.cuisines.join(" · ")}</span>
            <span>·</span>
            <span>{priceTier(restaurant.priceForTwo)}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {restaurant.address} · {restaurant.distanceKm} km away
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
          { label: "Rating", value: `⭐ ${restaurant.rating.toFixed(1)}` },
          { label: "Price", value: priceTier(restaurant.priceForTwo) },
          { label: "Cuisine", value: restaurant.cuisines.join(" • ") },
          { label: "Distance", value: `${restaurant.distanceKm} km` },
          { label: "Hours", value: restaurant.openNow ? "Open now" : "Closed" },
        ].map((block) => (
          <div key={block.label} className="rounded-xl border border-line bg-white/50 p-3 text-center">
            <p className="text-[11px] uppercase tracking-wide text-ink-soft">{block.label}</p>
            <p className="mt-1 truncate text-sm font-semibold text-ink">{block.value}</p>
          </div>
        ))}
      </div>

      {/* About */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">About this place</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-soft">{restaurant.description}</p>
        {restaurant.features.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {restaurant.features.map((f) => (
              <span
                key={f}
                className="rounded-full border border-line bg-paper-dim px-3 py-1 text-xs font-medium text-ink-soft"
              >
                {f}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Popular dishes */}
      {popularDishes.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">What people order</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {popularDishes.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* Menu */}
      {menuByCategory.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">Menu</h2>
          <div className="mt-4 space-y-8">
            {menuByCategory.map((group) => (
              <div key={group.category}>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-soft">
                  {group.category}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <MenuItemCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Price comparison */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">Compare prices</h2>
        <div className="mt-4">
          <PriceComparison itemName={flagshipItemName} rows={priceRows} />
        </div>
      </section>

      {/* Reviews */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">Reviews</h2>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
          <div className="rounded-2xl border border-line bg-white/50 p-4">
            <p className="price-mono text-4xl font-bold text-ink">{avgRating.toFixed(1)}</p>
            <div className="mt-1 flex items-center gap-1 text-turmeric-600">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${i < Math.round(avgRating) ? "fill-turmeric-500" : "fill-line"}`}
                  strokeWidth={0}
                />
              ))}
            </div>
            <p className="mt-1 text-xs text-ink-soft">{restaurant.reviewCount.toLocaleString("en-IN")} reviews</p>

            <div className="mt-4 space-y-1.5">
              {ratingBuckets.map((b) => (
                <div key={b.star} className="flex items-center gap-2 text-xs text-ink-soft">
                  <span className="w-3">{b.star}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-dim">
                    <div
                      className="h-full bg-turmeric-500"
                      style={{
                        width: `${restaurantReviews.length ? (b.count / restaurantReviews.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-dashed border-line p-3">
              <p className="text-xs font-bold text-ink">AI review summary</p>
              <p className="mt-1 text-xs text-ink-soft">
                Coming soon — Khao Hatke will summarize what diners love and what they don&rsquo;t.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {restaurantReviews.length > 0 ? (
              restaurantReviews.map((r) => <ReviewCard key={r.id} review={r} />)
            ) : (
              <p className="text-sm text-ink-soft">No reviews yet.</p>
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
