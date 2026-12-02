import { getAllRestaurantsForAdmin, getPriceComparisonsDb } from "@/lib/db/restaurants";
import { dishPriceComparisonsByRestaurant } from "@/data/restaurants";
import { PriceManager } from "@/components/admin/price-manager";
import type { DishPriceComparison } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminPricesPage() {
  const restaurants = await getAllRestaurantsForAdmin();

  const allComparisons: Record<string, DishPriceComparison[]> = {};
  const comparisonLists = await Promise.all(restaurants.map((r) => getPriceComparisonsDb(r.id)));
  restaurants.forEach((r, idx) => {
    const list = comparisonLists[idx];
    if (list.length > 0) {
      allComparisons[r.id] = list;
    } else if (dishPriceComparisonsByRestaurant[r.id]) {
      allComparisons[r.id] = dishPriceComparisonsByRestaurant[r.id];
    }
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-800 pb-5">
        <h1 className="font-display text-2xl font-bold text-white">Price Comparison Management</h1>
        <p className="mt-1 text-xs text-stone-400">
          Manage meal &amp; dish price comparisons across platforms with strict source verification.
        </p>
      </div>

      <PriceManager restaurants={restaurants} initialComparisons={allComparisons} />
    </div>
  );
}
