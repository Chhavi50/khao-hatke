"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UtensilsCrossed,
  CheckCircle,
  FileEdit,
  PowerOff,
  PlusCircle,
  ArrowRight,
  Loader2,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import type { Restaurant } from "@/types";

interface Stats {
  total: number;
  published: number;
  draft: number;
  inactive: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentRestaurants, setRecentRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/restaurants?limit=5");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        throw new Error("Failed to load dashboard data.");
      }
      const data = await res.json();
      setStats(data.stats);
      setRecentRestaurants((data.restaurants || []).slice(0, 5));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (isLoading && !stats) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4">
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
          <span>Loading admin overview...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Manage verified restaurants, publishing status, and directory listings in MongoDB Atlas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchDashboardData}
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

      {error && (
        <div className="rounded-xl border border-chili/40 bg-chili/10 p-4 text-xs text-chili">
          {error}
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Total Venues</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-ink">{stats?.total ?? 0}</p>
          <p className="mt-1 text-[11px] text-ink-soft">All managed restaurant records</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-curry-light">Published (Live)</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-curry/20 text-curry-light">
              <CheckCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-curry-light">{stats?.published ?? 0}</p>
          <p className="mt-1 text-[11px] text-ink-soft">Visible on public discovery page</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">Drafts</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
              <FileEdit className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-amber-400">{stats?.draft ?? 0}</p>
          <p className="mt-1 text-[11px] text-ink-soft">Unpublished; hidden from public</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#16120E]/90 p-5 shadow-card backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Inactive</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-800 text-stone-400">
              <PowerOff className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-stone-400">{stats?.inactive ?? 0}</p>
          <p className="mt-1 text-[11px] text-ink-soft">Temporarily closed or delisted</p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/admin/restaurants"
          className="group flex items-center justify-between rounded-2xl border border-white/10 bg-[#16120E]/80 p-6 transition-all hover:border-amber-500/40 hover:bg-[#1A1410]"
        >
          <div>
            <h3 className="font-display text-lg font-bold text-ink group-hover:text-amber-400 transition-colors">
              Manage Restaurant Catalog
            </h3>
            <p className="mt-1 text-xs text-ink-soft">
              Browse, filter by city or status, edit dining details, or toggle publish state.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-ink-soft group-hover:translate-x-1 group-hover:text-amber-400 transition-all" />
        </Link>

        <Link
          href="/admin/restaurants/new"
          className="group flex items-center justify-between rounded-2xl border border-white/10 bg-[#16120E]/80 p-6 transition-all hover:border-amber-500/40 hover:bg-[#1A1410]"
        >
          <div>
            <h3 className="font-display text-lg font-bold text-ink group-hover:text-amber-400 transition-colors">
              Add New Restaurant
            </h3>
            <p className="mt-1 text-xs text-ink-soft">
              Manually register a venue with custom menus, photos, operating hours, and location.
            </p>
          </div>
          <PlusCircle className="h-5 w-5 text-ink-soft group-hover:rotate-90 group-hover:text-amber-400 transition-all" />
        </Link>
      </div>

      {/* Recent Restaurants List */}
      <div className="rounded-2xl border border-white/10 bg-[#16120E]/90 p-6 shadow-card backdrop-blur-md">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Recently Managed Venues</h2>
            <p className="mt-0.5 text-xs text-ink-soft">Latest restaurants stored in database</p>
          </div>
          <Link
            href="/admin/restaurants"
            className="text-xs font-semibold text-amber-500 hover:text-amber-400 transition-colors"
          >
            View all →
          </Link>
        </div>

        {recentRestaurants.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-ink-soft">No restaurants found in database.</p>
            <Link
              href="/admin/restaurants/new"
              className="mt-3 inline-block text-xs font-bold text-amber-500 hover:underline"
            >
              + Add your first restaurant
            </Link>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/5">
            {recentRestaurants.map((res) => (
              <div key={res.id} className="flex flex-wrap items-center justify-between py-3.5 gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 overflow-hidden rounded-xl bg-stone-900 border border-white/10 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={res.image} alt={res.name} className="h-full w-full object-cover" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-ink">{res.name}</h4>
                    <p className="text-[11px] text-ink-soft">
                      {res.city} • {res.category} • ₹{res.priceForTwo || "—"} for two
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      res.published
                        ? "bg-curry/20 text-curry-light border border-curry/30"
                        : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    }`}
                  >
                    {res.published ? "Published" : "Draft"}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      res.active
                        ? "bg-stone-800 text-stone-200"
                        : "bg-chili/20 text-chili border border-chili/30"
                    }`}
                  >
                    {res.active ? "Active" : "Inactive"}
                  </span>

                  <Link
                    href={`/admin/restaurants/${res.id}/edit`}
                    className="font-semibold text-amber-500 hover:text-amber-400 px-2 py-1 hover:bg-white/5 rounded-lg transition-colors"
                  >
                    Edit
                  </Link>

                  <Link
                    href={`/restaurants/${res.slug || res.id}`}
                    target="_blank"
                    className="text-ink-soft hover:text-ink p-1 hover:bg-white/5 rounded-lg transition-colors"
                    title="View Public Page"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
