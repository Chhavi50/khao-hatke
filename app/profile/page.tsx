"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRound, Heart, Scale, MapPin, Info, ArrowRight, LogOut, CheckCircle2 } from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";
import { AuthPanel, type AuthUser } from "@/components/auth-panel";

export default function ProfilePage() {
  const router = useRouter();
  const { favoriteIds, refreshFavorites } = useFavorites();
  const { selectedIds } = useCompare();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { authenticated?: boolean; user?: AuthUser | null };
        setAuthUser(data.authenticated && data.user ? data.user : null);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setIsCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    void loadUser();
    window.addEventListener("khao-auth-change", loadUser);
    return () => window.removeEventListener("khao-auth-change", loadUser);
  }, [loadUser]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAuthUser(null);
      window.dispatchEvent(new Event("khao-auth-change"));
      await refreshFavorites();
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-dim px-3 py-1 text-xs font-semibold text-ink-soft">
          <UserRound className="h-3.5 w-3.5 text-curry-600" />
          <span>{authUser ? "Signed-In Food Passport" : "Local Food Passport"}</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          {authUser ? `Welcome, ${authUser.name}` : "Your Profile & Saved Data"}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft">
          {authUser
            ? `Signed in as ${authUser.email}. Your saved favorites are synced to your account.`
            : "Sign in or create an account below to sync your saved places, or continue using local-first storage."}
        </p>
      </div>

      {/* Account Status / Login & Signup Panel */}
      {!isCheckingAuth && (
        <div className="mt-8">
          {authUser ? (
            <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-curry/30 bg-curry/10 p-6 shadow-sm backdrop-blur-md">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-chili to-amber-500 text-lg font-bold text-white shadow-glow-orange">
                  {authUser.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-base font-bold text-ink">{authUser.name}</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> Active
                    </span>
                  </div>
                  <p className="text-xs text-ink-soft">{authUser.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#16120E] px-4 py-2 text-xs font-semibold text-stone-200 transition-colors hover:border-chili/40 hover:bg-chili/10 hover:text-white disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <AuthPanel
                  onSuccess={(user) => {
                    setAuthUser(user);
                    void refreshFavorites();
                  }}
                />
              </div>
              <div className="glass-card lg:col-span-5 flex items-start gap-3 rounded-3xl border border-curry/30 bg-curry/10 p-5 shadow-sm backdrop-blur-md">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-curry" />
                <div className="text-xs sm:text-sm text-ink-soft leading-relaxed">
                  <strong className="text-ink font-semibold">Local-First Option:</strong> You can also browse,
                  bookmark favorites, and compare bills without signing in using your browser storage.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Activity / Stats Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Saved Favorites Card */}
        <div className="glass-card flex flex-col justify-between rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/30">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                <Heart className="h-5 w-5 fill-rose-500/30" />
              </span>
              <span className="font-display text-3xl font-extrabold text-ink">{favoriteIds.length}</span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">Saved Favorites</h3>
            <p className="mt-1 text-xs text-ink-soft leading-relaxed">
              {favoriteIds.length === 0
                ? "You haven't saved any restaurants yet. Tap the heart icon on any place to bookmark it."
                : `You have ${favoriteIds.length} place${favoriteIds.length === 1 ? "" : "s"} bookmarked to revisit.`}
            </p>
          </div>
          <Link
            href="/favorites"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>View your favorites</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Active Comparisons Card */}
        <div className="glass-card flex flex-col justify-between rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/30">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-curry/15 border border-curry/30 text-curry">
                <Scale className="h-5 w-5" />
              </span>
              <span className="font-display text-3xl font-extrabold text-ink">{selectedIds.length}</span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">Comparison Queue</h3>
            <p className="mt-1 text-xs text-ink-soft leading-relaxed">
              {selectedIds.length === 0
                ? "No places currently staged for side-by-side comparison."
                : `Comparing ${selectedIds.length} restaurant${selectedIds.length === 1 ? "" : "s"} side-by-side.`}
            </p>
          </div>
          <Link
            href="/compare"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili hover:text-orange-400 transition-colors"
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
