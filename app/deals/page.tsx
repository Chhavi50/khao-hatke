import { findPublicDeals } from "@/lib/db-deals";
import { getPublishedRestaurants } from "@/lib/db/restaurants";
import { DealBrowser } from "@/components/deal-browser";

export const revalidate = 60;

export default async function DealsPage() {
  const [rawDeals, restaurants] = await Promise.all([
    findPublicDeals({ includeExpired: true }),
    getPublishedRestaurants({ limit: 100 }),
  ]);

  const publishedRestaurantIds = new Set(
    restaurants.flatMap((r) => [r.id, r.slug].filter(Boolean))
  );
  const deals = rawDeals.filter((d) => publishedRestaurantIds.has(d.restaurantId));

  return <DealBrowser initialDeals={deals} restaurants={restaurants} />;
}
