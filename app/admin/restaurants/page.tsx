import Link from "next/link";
import { getAllRestaurantsForAdmin } from "@/lib/db/restaurants";
import { RestaurantTable } from "@/components/admin/restaurant-table";
import { PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminRestaurantsPage() {
  const restaurants = await getAllRestaurantsForAdmin();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-800 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Restaurant Directory</h1>
          <p className="mt-1 text-xs text-stone-400">
            View, edit, filter, publish, and delete restaurants in your database.
          </p>
        </div>

        <Link
          href="/admin/restaurants/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add New Restaurant</span>
        </Link>
      </div>

      <RestaurantTable initialRestaurants={restaurants} />
    </div>
  );
}
