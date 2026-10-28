"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  createMenuItemAction,
  deleteMenuItemAction,
  updateMenuItemAction,
  type MenuItemInput,
} from "@/app/actions/admin";
import type { DbRestaurant } from "@/lib/db/mappers";
import type { MenuItem } from "@/types";
import {
  PlusCircle,
  Trash2,
  Edit2,
  CheckCircle,
  AlertCircle,
  Loader2,
  Utensils,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";

const MENU_CATEGORIES = ["Starters", "Main Course", "Pizza", "Burgers", "Beverages", "Desserts"];

interface Props {
  restaurants: DbRestaurant[];
  initialMenuItems: MenuItem[];
}

export function MenuManager({ restaurants, initialMenuItems }: Props) {
  const router = useRouter();
  const [selectedRestId, setSelectedRestId] = useState<string>(restaurants[0]?.id || "");
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialMenuItems);

  // New Item State
  const [name, setName] = useState("");
  const [categoryName, setCategoryName] = useState("Main Course");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isVeg, setIsVeg] = useState(false);
  const [isPopular, setIsPopular] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedRest = restaurants.find((r) => r.id === selectedRestId);
  const itemsForRest = menuItems.filter((m) => m.restaurantId === selectedRestId);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      if (!name.trim()) throw new Error("Dish name is required.");
      if (!price || isNaN(Number(price))) throw new Error("A valid price is required.");

      const payload: MenuItemInput = {
        restaurant_id: selectedRestId,
        category_name: categoryName,
        name: name.trim(),
        description: description.trim() || undefined,
        price: parseFloat(price),
        currency: "INR",
        image_url:
          imageUrl.trim() ||
          "https://images.unsplash.com/photo-1546833999-b9f581a1996d?q=80&w=800&auto=format&fit=crop",
        is_veg: isVeg,
        is_popular: isPopular,
        is_available: true,
      };

      const res = await createMenuItemAction(payload);
      if (!res.success) throw new Error(res.error || "Failed to add dish.");

      const newItem: MenuItem = {
        id: res.menuItem?.id || `m_${Date.now()}`,
        restaurantId: selectedRestId,
        name: payload.name,
        description: payload.description || "",
        category: payload.category_name as any,
        price: payload.price,
        image: payload.image_url || "",
        popular: payload.is_popular,
      };

      setMenuItems((prev) => [...prev, newItem]);
      setName("");
      setPrice("");
      setDescription("");
      setImageUrl("");
      setIsVeg(false);
      setIsPopular(false);
      setSuccessMsg(`"${newItem.name}" added to menu!`);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add dish");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteItem(id: string) {
    if (!confirm("Are you sure you want to remove this dish from the menu?")) return;

    startTransition(async () => {
      const res = await deleteMenuItemAction(id);
      if (res.success) {
        setMenuItems((prev) => prev.filter((m) => m.id !== id));
        router.refresh();
      } else {
        alert(res.error || "Failed to delete dish");
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Restaurant Selector Bar */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400">
            Select Restaurant to Manage:
          </label>
          <p className="text-xs text-stone-500 mt-0.5">
            Dishes added will appear on the selected restaurant detail page.
          </p>
        </div>

        <select
          value={selectedRestId}
          onChange={(e) => setSelectedRestId(e.target.value)}
          className="rounded-xl border border-stone-800 bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white focus:border-orange-500 focus:outline-none min-w-[240px]"
        >
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.city})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Add Dish Form */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
            Add Dish to {selectedRest?.name || "Restaurant"}
          </h2>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-3 text-xs text-emerald-300">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleAddItem} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-stone-300">Dish Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Butter Chicken Kulcha"
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-300">Category</label>
                <select
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  {MENU_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300">Price (₹ INR) *</label>
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="280"
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300">Dish Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ingredients, preparation style, portion size..."
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300">Dish Image URL</label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVeg}
                  onChange={(e) => setIsVeg(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-stone-800 bg-stone-900 text-orange-500"
                />
                <span>Vegetarian Dish</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-stone-800 bg-stone-900 text-orange-500"
                />
                <span>Tag as Best-Seller</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Adding to Menu...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" />
                  <span>Add Dish to Menu</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Existing Menu Dishes */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-800 bg-[#16120e] p-6">
          <div className="flex items-center justify-between border-b border-stone-800/80 pb-3 mb-4">
            <h2 className="font-display text-base font-bold text-white">
              Menu Dishes for {selectedRest?.name} ({itemsForRest.length})
            </h2>
          </div>

          {itemsForRest.length === 0 ? (
            <div className="py-12 text-center text-stone-500">
              <Utensils className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs">No dishes added for this restaurant yet.</p>
              <p className="text-[11px] text-stone-600">Use the form on the left to add items.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {itemsForRest.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-800/80 bg-stone-900/40 p-3 hover:bg-stone-900/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-stone-800 bg-stone-900">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-stone-600">
                          Dish
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-white text-xs truncate">{item.name}</p>
                        {item.popular && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.2 text-[9px] font-semibold text-amber-300">
                            ★ Best Seller
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-400">
                        {item.category} • <strong className="text-orange-400">₹{item.price}</strong>
                      </p>
                      {item.description && (
                        <p className="text-[10px] text-stone-500 truncate max-w-sm">{item.description}</p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    title="Delete dish"
                    disabled={isPending}
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-1.5 text-stone-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
