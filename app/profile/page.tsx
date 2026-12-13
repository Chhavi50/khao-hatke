"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Heart,
  Scale,
  ArrowRight,
  LogOut,
  CheckCircle2,
  Calendar,
  Pencil,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";
import type { AuthUser } from "@/components/auth-panel";
import { csrfHeaders } from "@/lib/csrf-client";

export default function ProfilePage() {
  const router = useRouter();
  const { favoriteIds, refreshFavorites } = useFavorites();
  const { selectedIds } = useCompare();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const loadUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/profile", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login?redirect=/profile");
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { user?: AuthUser | null };
        if (data.user) {
          setAuthUser(data.user);
          setEditName(data.user.name);
        }
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setIsCheckingAuth(false);
    }
  }, [router]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (editName.trim().length < 2) {
      setProfileError("Full name must be at least 2 characters.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: csrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ name: editName.trim() }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Failed to update profile.");
      }
      setAuthUser(data.user);
      setEditName(data.user.name);
      setIsEditing(false);
      setProfileSuccess("Profile updated successfully.");
      window.dispatchEvent(new Event("khao-auth-change"));
    } catch (err) {
      setProfileError((err as Error).message);
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", headers: csrfHeaders() });
      setAuthUser(null);
      window.dispatchEvent(new Event("khao-auth-change"));
      await refreshFavorites();
      router.push("/");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (isCheckingAuth || !authUser) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl items-center justify-center px-4 py-12">
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 className="h-4 w-4 animate-spin text-chili" />
          <span>Loading your profile...</span>
        </div>
      </div>
    );
  }

  const createdDateFormatted = authUser.createdAt
    ? new Date(authUser.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Unavailable";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-dim px-3 py-1 text-xs font-semibold text-ink-soft">
          <UserRound className="h-3.5 w-3.5 text-curry-600" />
          <span>Customer Account</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          Welcome, {authUser.name}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-soft">
          Manage your profile details, saved favorites, and restaurant reviews.
        </p>
      </div>

      {/* Account Card */}
      <div className="mt-8 glass-card rounded-3xl border border-curry/30 bg-[#16120E]/90 p-6 shadow-card backdrop-blur-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-chili to-amber-500 text-xl font-bold text-white shadow-glow-orange">
              {authUser.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-display text-lg font-bold text-ink">{authUser.name}</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Active
                </span>
              </div>
              <p className="mt-0.5 text-sm text-ink-soft">{authUser.email}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-soft/80">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                <span>Member since {createdDateFormatted}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setEditName(authUser.name);
                  setProfileError(null);
                  setProfileSuccess(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-stone-200 transition-colors hover:border-amber-500/40 hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#120E0A] px-4 py-2 text-xs font-semibold text-stone-200 transition-colors hover:border-chili/40 hover:bg-chili/10 hover:text-white disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
            </button>
          </div>
        </div>

        {profileError && (
          <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-chili/40 bg-chili/10 p-3 text-xs text-chili">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        {profileSuccess && (
          <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {isEditing && (
          <form onSubmit={handleSaveProfile} className="mt-5 border-t border-white/10 pt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-semibold text-ink">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="profile-email" className="block text-xs font-semibold text-ink-soft">
                  Email Address (read-only)
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={authUser.email}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A]/50 px-3.5 py-2.5 text-sm text-ink-soft cursor-not-allowed"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setProfileError(null);
                }}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-ink-soft hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingProfile}
                className="orange-glow-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
              >
                {isSavingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Activity / Stats Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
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
                ? "No restaurants queued for comparison yet."
                : `${selectedIds.length} restaurant${selectedIds.length === 1 ? "" : "s"} ready in your comparison table.`}
            </p>
          </div>
          <Link
            href="/compare"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>Go to compare engine</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
