"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PlusCircle,
  Search,
  Filter,
  Edit,
  Trash2,
  ExternalLink,
  CheckCircle,
  FileEdit,
  PowerOff,
  Power,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import type { Restaurant } from "@/types";

const CITIES = ["All", "Chandigarh", "Mohali", "Panchkula", "Delhi", "Zirakpur"];

export default function AdminRestaurantsListPage() {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "inactive">("all");

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<Restaurant | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const fetchRestaurants = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/restaurants");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        throw new Error("Failed to load restaurants.");
      }
      const data = await res.json();
      setRestaurants(data.restaurants || []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  const handleTogglePublished = async (restaurant: Restaurant) => {
    const nextStatus = !restaurant.published;
    try {
      const res = await fetch(`/api/admin/restaurants/${restaurant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status.");

      setRestaurants((prev) =>
        prev.map((r) => (r.id === restaurant.id ? { ...r, published: nextStatus } : r))
      );
      setActionNotice(
        `"${restaurant.name}" is now ${nextStatus ? "Published (Live)" : "Saved as Draft"}.`
      );
      setTimeout(() => setActionNotice(null), 3000);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleToggleActive = async (restaurant: Restaurant) => {
    const nextStatus = !restaurant.active;
    try {
      const res = await fetch(`/api/admin/restaurants/${restaurant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status.");

      setRestaurants((prev) =>
        prev.map((r) => (r.id === restaurant.id ? { ...r, active: nextStatus } : r))
      );
      setActionNotice(
        `"${restaurant.name}" is now ${nextStatus ? "Active" : "Marked Inactive"}.`
      );
      setTimeout(() => setActionNotice(null), 3000);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/restaurants/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete restaurant.");

      setRestaurants((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setActionNotice(`"${deleteTarget.name}" was permanently removed.`);
      setDeleteTarget(null);
      setTimeout(() => setActionNotice(null), 3000);
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Client-side filtering
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((r) => {
      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          r.name.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.cuisines.some((c) => c.toLowerCase().includes(q));
        if (!matches) return false;
      }

      // City filter
      if (selectedCity !== "All" && r.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }

      // Status filter
      if (statusFilter === "published" && (!r.published || !r.active)) return false;
      if (statusFilter === "draft" && r.published) return false;
      if (statusFilter === "inactive" && r.active) return false;

      return true;
    });
  }, [restaurants, searchQuery, selectedCity, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Restaurant Management
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Review, publish, edit, or deactivate restaurants across the database.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchRestaurants}
            disabled={isLoading}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#16120E] px-3.5 py-2 text-xs font-semibold text-ink-soft hover:text-ink hover:bg-white/5 transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <Link
            href="/admin/restaurants/new"
            className="orange-glow-btn flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white shadow-glow-orange"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add Restaurant</span>
          </Link>
        </div>
      </div>

      {actionNotice && (
        <div className="rounded-xl border border-curry/40 bg-curry/10 p-3.5 text-xs text-curry-light">
          {actionNotice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-chili/40 bg-chili/10 p-4 text-xs text-chili">
          {error}
        </div>
      )}

      {/* Controls & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#16120E]/90 p-4 backdrop-blur-md">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-ink-soft/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by restaurant name, cuisine, city..."
            className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-3.5 py-2 text-xs text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* City filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-ink-soft">City:</span>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#120E0A] px-3 py-1.5 text-xs text-ink focus:border-amber-500 focus:outline-none"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Status Tabs */}
          <div className="flex rounded-xl border border-white/10 bg-[#120E0A] p-0.5 text-xs">
            {(["all", "published", "draft", "inactive"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1 capitalize transition-all ${
                  statusFilter === tab
                    ? "bg-amber-500 text-stone-950 font-bold shadow-glow-orange"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#16120E]/90 shadow-card backdrop-blur-md">
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-xs text-ink-soft">
            <Loader2 className="h-5 w-5 animate-spin text-amber-500 mr-2" />
            Loading restaurant list...
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm text-ink-soft">No restaurants match your current filter.</p>
            {(searchQuery || selectedCity !== "All" || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCity("All");
                  setStatusFilter("all");
                }}
                className="mt-3 text-xs font-semibold text-amber-500 hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-[#14100C] text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                <tr>
                  <th className="px-4 py-3.5">Venue</th>
                  <th className="px-4 py-3.5">City &amp; Locality</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price / 2</th>
                  <th className="px-4 py-3.5">Rating</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredRestaurants.map((res) => (
                  <tr key={res.id} className="hover:bg-white/[0.02] transition-colors">
                    {/* Venue */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-stone-900 border border-white/10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={res.image} alt={res.name} className="h-full w-full object-cover" />
                        </div>
                        <div>
                          <p className="font-semibold text-ink">{res.name}</p>
                          <p className="text-[10px] text-ink-soft font-mono">
                            slug: {res.slug || res.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* City */}
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{res.city}</p>
                      <p className="text-[10px] text-ink-soft truncate max-w-[150px]">
                        {res.locality || res.address}
                      </p>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3.5">
                      <span className="rounded-md border border-white/10 bg-[#120E0A] px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                        {res.category}
                      </span>
                      <p className="mt-1 text-[10px] text-ink-soft truncate max-w-[130px]">
                        {res.cuisines?.slice(0, 2).join(", ")}
                      </p>
                    </td>

                    {/* Price */}
                    <td className="px-4 py-3.5 font-mono text-ink">
                      {res.priceForTwo ? `₹${res.priceForTwo}` : "—"}
                    </td>

                    {/* Rating */}
                    <td className="px-4 py-3.5">
                      <span className="font-bold text-amber-400">★ {res.rating.toFixed(1)}</span>
                    </td>

                    {/* Status Badges */}
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                            res.published
                              ? "bg-curry/20 text-curry-light border border-curry/30"
                              : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                          }`}
                        >
                          {res.published ? "Published" : "Draft"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                            res.active
                              ? "bg-stone-800 text-stone-300"
                              : "bg-chili/20 text-chili border border-chili/30"
                          }`}
                        >
                          {res.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </td>

                    {/* Action Controls */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Publish / Unpublish Toggle */}
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(res)}
                          title={res.published ? "Switch to Draft" : "Publish to live website"}
                          className="rounded-lg p-1.5 text-ink-soft hover:text-amber-400 hover:bg-white/5 transition-colors"
                        >
                          {res.published ? (
                            <FileEdit className="h-4 w-4" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-curry-light" />
                          )}
                        </button>

                        {/* Active / Inactive Toggle */}
                        <button
                          type="button"
                          onClick={() => handleToggleActive(res)}
                          title={res.active ? "Mark as Inactive" : "Reactivate restaurant"}
                          className="rounded-lg p-1.5 text-ink-soft hover:text-ink hover:bg-white/5 transition-colors"
                        >
                          {res.active ? (
                            <PowerOff className="h-4 w-4 text-stone-400" />
                          ) : (
                            <Power className="h-4 w-4 text-curry-light" />
                          )}
                        </button>

                        {/* Edit Link */}
                        <Link
                          href={`/admin/restaurants/${res.id}/edit`}
                          title="Edit restaurant"
                          className="rounded-lg p-1.5 text-ink-soft hover:text-amber-400 hover:bg-white/5 transition-colors"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>

                        {/* View Public Page */}
                        <Link
                          href={`/restaurants/${res.slug || res.id}`}
                          target="_blank"
                          title="View on website"
                          className="rounded-lg p-1.5 text-ink-soft hover:text-ink hover:bg-white/5 transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(res)}
                          title="Delete restaurant"
                          className="rounded-lg p-1.5 text-ink-soft hover:text-chili hover:bg-chili/10 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-chili/40 bg-[#16120E] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-chili">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-chili/10">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-ink">Delete Restaurant?</h3>
            </div>

            <p className="mt-3 text-xs text-ink-soft leading-relaxed">
              Are you sure you want to delete <strong className="text-ink font-semibold">&ldquo;{deleteTarget.name}&rdquo;</strong>? This will permanently remove the record from MongoDB Atlas.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-white/10 bg-[#120E0A] px-4 py-2 text-xs font-semibold text-ink-soft hover:text-ink"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="flex items-center gap-1.5 rounded-xl bg-chili px-4 py-2 text-xs font-bold text-white hover:bg-chili/90 disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                <span>{isDeleting ? "Deleting..." : "Confirm Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
