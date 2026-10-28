import Link from "next/link";
import { getAdminMetrics } from "@/lib/db/restaurants";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  UtensilsCrossed,
  PlusCircle,
  FileText,
  Sparkles,
  Archive,
  Database,
  ArrowRight,
  MenuSquare,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const metrics = await getAdminMetrics();
  const isConfigured = isSupabaseConfigured();

  return (
    <div className="space-y-8">
      {/* Top Welcome & Status Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-800 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Administrative Overview</h1>
          <p className="mt-1 text-sm text-stone-400">
            Real-time management dashboard for Khao Hatke directory, menus, pricing, and offers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/restaurants/new"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add Restaurant</span>
          </Link>
        </div>
      </div>

      {/* Supabase Connection Status Card */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 backdrop-blur-md ${
          metrics.isDatabaseConnected
            ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-200"
            : "border-amber-500/40 bg-amber-950/30 text-amber-200"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {metrics.isDatabaseConnected ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-semibold text-sm">
                {metrics.isDatabaseConnected
                  ? "PostgreSQL Database Connected"
                  : "Database Configuration Pending (Showing Fallback Data)"}
              </p>
              <p className="mt-0.5 text-xs opacity-80 leading-relaxed">
                {metrics.isDatabaseConnected
                  ? "Supabase PostgreSQL is the active source of truth for all administrator-managed records."
                  : "Add your NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local to enable persistent cloud storage."}
              </p>
            </div>
          </div>

          <Link
            href="/admin/settings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900/60 px-3 py-1.5 text-xs font-medium hover:border-orange-500/50 hover:text-white"
          >
            <span>View Setup Guide</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Real Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
        <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">Total Venues</p>
          <p className="mt-2 text-2xl font-bold text-white">{metrics.totalRestaurants}</p>
        </div>

        <div className="rounded-2xl border border-emerald-900/40 bg-emerald-950/20 p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">Published</p>
          <p className="mt-2 text-2xl font-bold text-emerald-300">{metrics.publishedRestaurants}</p>
        </div>

        <div className="rounded-2xl border border-amber-900/40 bg-amber-950/20 p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">Drafts</p>
          <p className="mt-2 text-2xl font-bold text-amber-300">{metrics.draftRestaurants}</p>
        </div>

        <div className="rounded-2xl border border-stone-800 bg-stone-900/40 p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">Archived</p>
          <p className="mt-2 text-2xl font-bold text-stone-300">{metrics.archivedRestaurants}</p>
        </div>

        <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">Menu Items</p>
          <p className="mt-2 text-2xl font-bold text-white">{metrics.totalMenuItems}</p>
        </div>

        <div className="rounded-2xl border border-orange-900/40 bg-orange-950/20 p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-400">Active Deals</p>
          <p className="mt-2 text-2xl font-bold text-orange-300">{metrics.activeDeals}</p>
        </div>

        <div className="rounded-2xl border border-stone-800 bg-stone-900/40 p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">Expired</p>
          <p className="mt-2 text-2xl font-bold text-stone-400">{metrics.expiredDeals}</p>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div>
        <h2 className="font-display text-lg font-bold text-white mb-4">Quick Management Actions</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/admin/restaurants/new"
            className="group rounded-2xl border border-stone-800 bg-[#16120e] p-5 transition-all hover:border-orange-500/50 hover:bg-stone-900/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/30 group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <PlusCircle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-bold text-white">Add New Restaurant</h3>
            <p className="mt-1 text-xs text-stone-400">
              Create a new dining spot, configure details, upload images, and publish immediately.
            </p>
          </Link>

          <Link
            href="/admin/restaurants"
            className="group rounded-2xl border border-stone-800 bg-[#16120e] p-5 transition-all hover:border-orange-500/50 hover:bg-stone-900/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/30 group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-bold text-white">Manage Listings</h3>
            <p className="mt-1 text-xs text-stone-400">
              Filter by publication status, edit venue details, update gallery, or archive restaurants.
            </p>
          </Link>

          <Link
            href="/admin/menu"
            className="group rounded-2xl border border-stone-800 bg-[#16120e] p-5 transition-all hover:border-orange-500/50 hover:bg-stone-900/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/30 group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <MenuSquare className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-bold text-white">Manage Menu Dishes</h3>
            <p className="mt-1 text-xs text-stone-400">
              Add dishes, set prices in INR, tag popular meals, and control item availability.
            </p>
          </Link>

          <Link
            href="/admin/deals"
            className="group rounded-2xl border border-stone-800 bg-[#16120e] p-5 transition-all hover:border-orange-500/50 hover:bg-stone-900/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/30 group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-bold text-white">Manage Deals & Offers</h3>
            <p className="mt-1 text-xs text-stone-400">
              Publish coupon codes, set percentage or flat savings, and manage expiry schedules.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
