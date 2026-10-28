"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  toggleRestaurantStatusAction,
  deleteRestaurantAction,
} from "@/app/actions/admin";
import type { DbRestaurant } from "@/lib/db/mappers";
import {
  Search,
  ExternalLink,
  Edit,
  Trash2,
  CheckCircle,
  FileEdit,
  Archive,
  AlertTriangle,
  Loader2,
  PlusCircle,
} from "lucide-react";

interface Props {
  initialRestaurants: DbRestaurant[];
}

export function RestaurantTable({ initialRestaurants }: Props) {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<DbRestaurant[]>(initialRestaurants);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "archived">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmModalId, setConfirmModalId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Filtered list
  const filtered = restaurants.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const matchesQuery =
      !query ||
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      r.city.toLowerCase().includes(query.toLowerCase()) ||
      r.category.toLowerCase().includes(query.toLowerCase()) ||
      r.cuisines.some((c) => c.toLowerCase().includes(query.toLowerCase()));
    return matchesStatus && matchesQuery;
  });

  async function handleStatusChange(id: string, newStatus: "published" | "draft" | "archived") {
    startTransition(async () => {
      const res = await toggleRestaurantStatusAction(id, newStatus);
      if (res.success) {
        setRestaurants((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
        );
        router.refresh();
      } else {
        alert(res.error || "Failed to update status");
      }
    });
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    startTransition(async () => {
      const res = await deleteRestaurantAction(id);
      if (res.success) {
        setRestaurants((prev) => prev.filter((r) => r.id !== id));
        setConfirmModalId(null);
        router.refresh();
      } else {
        alert(res.error || "Failed to delete restaurant");
      }
      setDeletingId(null);
    });
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search by name, city, cuisine..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 pl-9 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-500" />
        </div>

        {/* Status Pill Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(["all", "published", "draft", "archived"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === status
                  ? "bg-orange-500/20 text-orange-400 border border-orange-500/40"
                  : "bg-stone-900/60 text-stone-400 border border-stone-800 hover:text-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto rounded-2xl border border-stone-800 bg-[#16120e] shadow-xl">
        <table className="w-full text-left text-xs text-stone-300">
          <thead className="border-b border-stone-800 bg-stone-900/40 text-[11px] uppercase tracking-wider text-stone-400">
            <tr>
              <th className="px-4 py-3.5">Venue</th>
              <th className="px-4 py-3.5">Location</th>
              <th className="px-4 py-3.5">Cuisine & Tier</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-800/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-stone-400">
                  <p className="text-sm">No restaurants found matching your criteria.</p>
                  <Link
                    href="/admin/restaurants/new"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 hover:underline"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Create a new restaurant</span>
                  </Link>
                </td>
              </tr>
            ) : (
              filtered.map((restaurant) => (
                <tr key={restaurant.id} className="hover:bg-stone-900/30 transition-colors">
                  {/* Venue info */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-stone-800 bg-stone-900">
                        {restaurant.primary_image ? (
                          <Image
                            src={restaurant.primary_image}
                            alt={restaurant.name}
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-stone-600">
                            No Img
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{restaurant.name}</p>
                        <p className="text-[10px] text-stone-500 font-mono truncate">{restaurant.slug}</p>
                      </div>
                    </div>
                  </td>

                  {/* Location */}
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-200 truncate">{restaurant.city}</p>
                    <p className="text-[11px] text-stone-500 truncate max-w-[200px]">{restaurant.address}</p>
                  </td>

                  {/* Cuisine & Price */}
                  <td className="px-4 py-3">
                    <p className="truncate text-stone-200">
                      {restaurant.category} {restaurant.cuisines?.length > 0 && `• ${restaurant.cuisines[0]}`}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {restaurant.price_range ? `₹${restaurant.price_range} for two` : "Price unlisted"}
                    </p>
                  </td>

                  {/* Status Badge & Quick Toggle */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          restaurant.status === "published"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : restaurant.status === "draft"
                            ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                            : "bg-stone-800 text-stone-400 border border-stone-700"
                        }`}
                      >
                        {restaurant.status}
                      </span>

                      {/* Status toggle buttons */}
                      <div className="flex items-center gap-1">
                        {restaurant.status !== "published" && (
                          <button
                            title="Publish to live website"
                            disabled={isPending}
                            onClick={() => handleStatusChange(restaurant.id, "published")}
                            className="rounded p-1 text-stone-500 hover:text-emerald-400 hover:bg-emerald-950/40"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {restaurant.status !== "draft" && (
                          <button
                            title="Set to draft"
                            disabled={isPending}
                            onClick={() => handleStatusChange(restaurant.id, "draft")}
                            className="rounded p-1 text-stone-500 hover:text-amber-400 hover:bg-amber-950/40"
                          >
                            <FileEdit className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {restaurant.status !== "archived" && (
                          <button
                            title="Archive"
                            disabled={isPending}
                            onClick={() => handleStatusChange(restaurant.id, "archived")}
                            className="rounded p-1 text-stone-500 hover:text-stone-300 hover:bg-stone-800"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {/* View live public page */}
                      <Link
                        href={`/restaurants/${restaurant.slug}`}
                        target="_blank"
                        title="View on website"
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-white transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>

                      {/* Edit */}
                      <Link
                        href={`/admin/restaurants/${restaurant.id}/edit`}
                        title="Edit restaurant"
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-orange-400 transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>

                      {/* Delete Trigger */}
                      <button
                        title="Delete permanently"
                        onClick={() => setConfirmModalId(restaurant.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-950/40 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-stone-800 bg-[#16120e] p-6 shadow-2xl">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/30">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-white">Delete Restaurant?</h3>
            <p className="mt-1 text-xs text-stone-400">
              Are you sure you want to delete this restaurant? All associated menu items, price comparisons, and deals will also be permanently removed.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmModalId(null)}
                className="rounded-xl border border-stone-800 bg-stone-900/60 px-4 py-2 text-xs font-semibold text-stone-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => handleDelete(confirmModalId)}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deletingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
