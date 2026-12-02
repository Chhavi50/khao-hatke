import { getAllRestaurantsForAdmin, getMenuItemsDb } from "@/lib/db/restaurants";
import { menuItems as demoMenuItems } from "@/data/restaurants";
import { MenuManager } from "@/components/admin/menu-manager";
import type { MenuItem } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const restaurants = await getAllRestaurantsForAdmin();

  // Load menu items for all restaurants in parallel
  const itemLists = await Promise.all(restaurants.map((r) => getMenuItemsDb(r.id)));
  const allItems: MenuItem[] = itemLists.flat();

  const finalItems = allItems.length > 0 ? allItems : demoMenuItems;

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-800 pb-5">
        <h1 className="font-display text-2xl font-bold text-white">Menu &amp; Dish Management</h1>
        <p className="mt-1 text-xs text-stone-400">
          Add, edit, set prices, and manage menu items for all restaurants.
        </p>
      </div>

      <MenuManager restaurants={restaurants} initialMenuItems={finalItems} />
    </div>
  );
}
