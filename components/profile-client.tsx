"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  LogOut,
  Mail,
  MapPin,
  Scale,
  UserRound,
} from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";
import { useAuth } from "@/components/auth-provider";
import type { PublicUser } from "@/types/auth";

export function ProfileClient({ user }: { user: PublicUser }) {
  const router = useRouter();
  const { favoriteIds } = useFavorites();
  const { selectedIds } = useCompare();
  const { logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    await logout();
    router.push("/signin");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-curry/30 bg-curry/10 px-3 py-1 text-xs font-semibold text-curry-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-curry" />
            <span>Verified Food Passport</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            {user.name}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
            <Mail className="h-4 w-4 text-chili" />
            <span>{user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-chili/50 hover:bg-chili/10 hover:text-white disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>

      {/* Account Summary Card */}
      <div className="glass-card mt-8 flex flex-col gap-3 rounded-3xl border border-white/10 bg-[#16120E]/85 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-chili/15 text-chili">
            <UserRound className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">MongoDB Account Active</p>
            <p className="text-xs text-ink-soft">
              Member since {new Date(user.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
            </p>
          </div>
        </div>
        <Link
          href="/forgot-password"
          className="text-xs font-semibold text-turmeric hover:text-amber-300"
        >
          Reset password
        </Link>
      </div>

      {/* Activity / Stats Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="glass-card flex flex-col justify-between rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/30">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
                <Heart className="h-5 w-5 fill-rose-500/30" />
              </span>
              <span className="font-display text-3xl font-extrabold text-ink">{favoriteIds.length}</span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">Saved Favorites</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              {favoriteIds.length === 0
                ? "You haven't saved any restaurants yet. Tap the heart icon on any place to bookmark it."
                : `You have ${favoriteIds.length} place${favoriteIds.length === 1 ? "" : "s"} bookmarked to revisit.`}
            </p>
          </div>
          <Link
            href="/favorites"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili transition-colors hover:text-orange-400"
          >
            <span>View your favorites</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="glass-card flex flex-col justify-between rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/30">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-curry/30 bg-curry/15 text-curry">
                <Scale className="h-5 w-5" />
              </span>
              <span className="font-display text-3xl font-extrabold text-ink">{selectedIds.length}</span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">Comparison Queue</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              {selectedIds.length === 0
                ? "No places currently staged for side-by-side comparison."
                : `Comparing ${selectedIds.length} restaurant${selectedIds.length === 1 ? "" : "s"} side-by-side.`}
            </p>
          </div>
          <Link
            href="/compare"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili transition-colors hover:text-orange-400"
          >
            <span>Open comparison table</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Preferences & Regions */}
      <div className="glass-card mt-10 rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 backdrop-blur-md">
        <h3 className="font-display text-base font-bold text-ink">Service Region &amp; City Selection</h3>
        <p className="mt-1 text-xs text-ink-soft">
          Khao Hatke currently benchmarks restaurants, menu items, and delivery pricing across:
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {["Chandigarh", "Mohali", "Panchkula", "Delhi"].map((city) => (
            <Link
              key={city}
              href={`/restaurants?city=${encodeURIComponent(city)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-ink transition-all hover:border-chili/40 hover:bg-white/10 hover:text-white"
            >
              <MapPin className="h-3.5 w-3.5 text-chili" />
              <span>{city}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
