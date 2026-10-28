import { getAllRestaurantsForAdmin, getDealsDb } from "@/lib/db/restaurants";
import { DealManager } from "@/components/admin/deal-manager";

export const dynamic = "force-dynamic";

export default async function AdminDealsPage() {
  const [restaurants, deals] = await Promise.all([
    getAllRestaurantsForAdmin(),
    getDealsDb(),
  ]);

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-800 pb-5">
        <h1 className="font-display text-2xl font-bold text-white">Deals &amp; Offers Management</h1>
        <p className="mt-1 text-xs text-stone-400">
          Publish and manage discounts, coupon codes, and platform promotions.
        </p>
      </div>

      <DealManager restaurants={restaurants} initialDeals={deals} />
    </div>
  );
}
