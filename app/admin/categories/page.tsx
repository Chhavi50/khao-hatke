import { getAllRestaurantsForAdmin } from "@/lib/db/restaurants";
import { Tag, Utensils, AlertCircle, Layers } from "lucide-react";

export const dynamic = "force-dynamic";

const SYSTEM_CATEGORIES = [
  { name: "Restaurant", emoji: "🍽️", description: "Full-service casual or fine-dining establishments." },
  { name: "Cafe", emoji: "☕", description: "Coffee-forward spaces suited for remote work and casual catch-ups." },
  { name: "Fast Food", emoji: "🍔", description: "Quick-service, takeaway, and high-turnover casual food." },
  { name: "Bakery", emoji: "🥐", description: "Artisan breads, pastries, and baked confections." },
  { name: "Dessert", emoji: "🍨", description: "Ice creams, shakes, waffles, and sweet dessert bars." },
];

const POPULAR_CUISINES = [
  "Indian",
  "Cafe",
  "Pizza",
  "Burgers",
  "Chinese",
  "Desserts",
  "Healthy",
  "Breakfast",
  "Italian",
  "Continental",
];

export default async function AdminCategoriesPage() {
  const restaurants = await getAllRestaurantsForAdmin();

  // Calculate live usage counts
  const categoryCounts = new Map<string, number>();
  const cuisineCounts = new Map<string, number>();

  for (const r of restaurants) {
    categoryCounts.set(r.category, (categoryCounts.get(r.category) || 0) + 1);
    for (const c of r.cuisines || []) {
      cuisineCounts.set(c, (cuisineCounts.get(c) || 0) + 1);
    }
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="border-b border-stone-800 pb-5">
        <h1 className="font-display text-2xl font-bold text-white">Categories &amp; Cuisines</h1>
        <p className="mt-1 text-xs text-stone-400">
          Manage system restaurant types, discovery tags, and view referenced venue counts.
        </p>
      </div>

      {/* Safety Notice */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200">
        <div className="flex items-center gap-2 font-semibold text-amber-300 mb-1">
          <AlertCircle className="h-4 w-4" />
          <span>Category Referential Integrity</span>
        </div>
        <p className="opacity-80 text-[11px] leading-relaxed">
          Categories currently referenced by active restaurants cannot be removed to prevent orphaned filter states on the public website.
        </p>
      </div>

      {/* Section 1: Core Categories */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-800/80 pb-3">
          <Layers className="h-5 w-5 text-orange-400" />
          <h2 className="font-display text-base font-bold text-white">Primary Restaurant Categories</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SYSTEM_CATEGORIES.map((cat) => {
            const count = categoryCounts.get(cat.name) || 0;
            return (
              <div
                key={cat.name}
                className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{cat.emoji}</span>
                    <span className="rounded-full bg-orange-500/15 border border-orange-500/30 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                      {count} {count === 1 ? "venue" : "venues"}
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold text-sm text-white">{cat.name}</h3>
                  <p className="mt-1 text-[11px] text-stone-400 leading-relaxed">{cat.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: Cuisines */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-800/80 pb-3">
          <Tag className="h-5 w-5 text-orange-400" />
          <h2 className="font-display text-base font-bold text-white">Cuisine Classifications</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {POPULAR_CUISINES.map((cuisine) => {
            const count = cuisineCounts.get(cuisine) || 0;
            return (
              <div
                key={cuisine}
                className="rounded-xl border border-stone-800 bg-stone-900/40 p-3 flex items-center justify-between"
              >
                <span className="font-medium text-xs text-stone-200">{cuisine}</span>
                <span className="text-[10px] font-mono text-stone-500 bg-stone-800/80 px-1.5 py-0.5 rounded">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
