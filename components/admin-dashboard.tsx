"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Pencil,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { Restaurant } from "@/types";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastLoginAt?: string | null;
}

interface AdminStats {
  totalAccounts: number;
  loggedInAccounts: number;
  activeLast24h: number;
  totalRestaurants: number;
  recentUsers: AdminUserRow[];
}

export function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add restaurant form state
  const [name, setName] = useState("");
  const [city, setCity] = useState("Chandigarh");
  const [category, setCategory] = useState("Restaurant");
  const [address, setAddress] = useState("");
  const [cuisinesInput, setCuisinesInput] = useState("Indian, Cafe");
  const [priceForTwo, setPriceForTwo] = useState("600");
  const [bestPrice, setBestPrice] = useState("500");
  const [offer, setOffer] = useState("");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [isVeg, setIsVeg] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // User CRUD state
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [userSubmitting, setUserSubmitting] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [userSuccess, setUserSuccess] = useState<string | null>(null);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserPassword, setEditUserPassword] = useState("");
  const [userSavingId, setUserSavingId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, restRes] = await Promise.all([
        fetch("/api/admin/stats", { cache: "no-store" }),
        fetch("/api/admin/restaurants", { cache: "no-store" }),
      ]);

      if (statsRes.status === 401 || restRes.status === 401) {
        router.push("/admin/login");
        return;
      }

      const statsData = await statsRes.json();
      const restData = await restRes.json();

      if (!statsRes.ok) throw new Error(statsData.error || "Failed to load stats.");
      if (!restRes.ok) throw new Error(restData.error || "Failed to load restaurants.");

      setStats(statsData);
      setRestaurants(restData.restaurants || []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  const handleAddRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);

    try {
      const cuisines = cuisinesInput
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          category,
          address,
          cuisines,
          priceForTwo: Number(priceForTwo) || null,
          bestPrice: Number(bestPrice) || null,
          offer,
          image,
          description,
          isVeg,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not add restaurant.");
      }

      setFormSuccess(`Added "${data.restaurant?.name || name}" successfully.`);
      setName("");
      setAddress("");
      setOffer("");
      setImage("");
      setDescription("");
      await loadData();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRestaurant = async (id: string, restName: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/restaurants/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setRestaurants((prev) => prev.filter((r) => r.id !== id));
        setStats((prev) =>
          prev ? { ...prev, totalRestaurants: Math.max(0, prev.totalRestaurants - 1) } : prev
        );
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Failed to delete ${restName}.`);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    setUserSuccess(null);
    setUserSubmitting(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not create user.");
      }

      setUserSuccess(`User "${data.user?.name || newUserName}" created.`);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setShowAddUser(false);
      await loadData();
    } catch (err) {
      setUserError((err as Error).message);
    } finally {
      setUserSubmitting(false);
    }
  };

  const startEditingUser = (u: AdminUserRow) => {
    setEditingUserId(u.id);
    setEditUserName(u.name);
    setEditUserEmail(u.email);
    setEditUserPassword("");
    setUserError(null);
    setUserSuccess(null);
  };

  const handleUpdateUser = async (e: React.FormEvent, userId: string) => {
    e.preventDefault();
    setUserError(null);
    setUserSuccess(null);
    setUserSavingId(userId);

    try {
      const payload: Record<string, string> = {
        name: editUserName,
        email: editUserEmail,
      };
      if (editUserPassword.trim()) {
        payload.newPassword = editUserPassword;
      }

      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update user.");
      }

      setUserSuccess(`Updated "${data.user?.name || editUserName}".`);
      setEditingUserId(null);
      setEditUserPassword("");
      await loadData();
    } catch (err) {
      setUserError((err as Error).message);
    } finally {
      setUserSavingId(null);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    setUserError(null);
    setUserSuccess(null);
    setDeletingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Failed to delete ${userName}.`);
      }
      setUserSuccess(`Deleted user "${userName}".`);
      if (editingUserId === userId) setEditingUserId(null);
      await loadData();
    } catch (err) {
      setUserError((err as Error).message);
    } finally {
      setDeletingUserId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin Panel</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
            Accounts &amp; Restaurants
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-ink hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-chili/40 bg-chili/10 px-4 py-2 text-xs font-semibold text-chili hover:bg-chili hover:text-white transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-chili/40 bg-chili/10 p-4 text-xs text-chili-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-chili" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-chili/15 text-chili">
              <Users className="h-5 w-5" />
            </span>
            <span className="font-display text-3xl font-extrabold text-ink">
              {stats ? stats.totalAccounts : "—"}
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">Registered Accounts</p>
          <p className="mt-1 text-xs text-ink-soft">Verified user accounts in database</p>
        </div>

        <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-curry/15 text-curry">
              <UserCheck className="h-5 w-5" />
            </span>
            <span className="font-display text-3xl font-extrabold text-ink">
              {stats ? stats.loggedInAccounts : "—"}
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">Accounts Logged In</p>
          <p className="mt-1 text-xs text-ink-soft">
            {stats ? `${stats.activeLast24h} active in the last 24 hours` : "Loading activity..."}
          </p>
        </div>

        <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-turmeric/15 text-turmeric">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            <span className="font-display text-3xl font-extrabold text-ink">
              {stats ? stats.totalRestaurants : "—"}
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">Total Restaurants</p>
          <p className="mt-1 text-xs text-ink-soft">Available across discovery &amp; search</p>
        </div>
      </div>

      {/* Main Grid: Add Restaurant + User Accounts */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Add Restaurant Form */}
        <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-chili" />
            <h2 className="font-display text-lg font-bold text-ink">Add New Restaurant</h2>
          </div>

          {formError && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-chili/40 bg-chili/10 p-3 text-xs text-chili-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-chili" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-curry/40 bg-curry/10 p-3 text-xs text-curry-400">
              <Check className="h-4 w-4 shrink-0 text-curry" />
              <span>{formSuccess}</span>
            </div>
          )}

          <form onSubmit={handleAddRestaurant} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Restaurant Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Cafe Aroma"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                >
                  <option value="Chandigarh">Chandigarh</option>
                  <option value="Mohali">Mohali</option>
                  <option value="Panchkula">Panchkula</option>
                  <option value="Delhi">Delhi</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                >
                  <option value="Restaurant">Restaurant</option>
                  <option value="Cafe">Cafe</option>
                  <option value="Fast Food">Fast Food</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Dessert">Dessert</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Cuisines (comma-separated)</label>
                <input
                  type="text"
                  value={cuisinesInput}
                  onChange={(e) => setCuisinesInput(e.target.value)}
                  placeholder="Indian, Cafe, Pizza"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Sector 17, Chandigarh"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-ink">Price for Two (₹)</label>
                <input
                  type="number"
                  min={50}
                  value={priceForTwo}
                  onChange={(e) => setPriceForTwo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Best Deal Price (₹)</label>
                <input
                  type="number"
                  min={50}
                  value={bestPrice}
                  onChange={(e) => setBestPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Offer Badge</label>
                <input
                  type="text"
                  value={offer}
                  onChange={(e) => setOffer(e.target.value)}
                  placeholder="20% OFF"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Image URL (optional)</label>
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cozy spot known for wood-fired pizza and cold brew."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2 text-sm text-ink focus:border-chili focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-soft">
              <input
                type="checkbox"
                checked={isVeg}
                onChange={(e) => setIsVeg(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#120E0A] text-chili"
              />
              <span>Pure Vegetarian</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="orange-glow-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Restaurant...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" />
                  <span>Add Restaurant</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* User Accounts Management */}
        <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-curry" />
              <h2 className="font-display text-lg font-bold text-ink">User Accounts</h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAddUser((prev) => !prev);
                setUserError(null);
                setUserSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-curry/40 bg-curry/10 px-3 py-1.5 text-xs font-semibold text-curry-400 transition-colors hover:bg-curry hover:text-white"
            >
              {showAddUser ? <X className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
              <span>{showAddUser ? "Close" : "Add User"}</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            Add, update, or remove verified user accounts and monitor login activity.
          </p>

          {userError && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-chili/40 bg-chili/10 p-3 text-xs text-chili-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-chili" />
              <span>{userError}</span>
            </div>
          )}

          {userSuccess && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-curry/40 bg-curry/10 p-3 text-xs text-curry-400">
              <Check className="h-4 w-4 shrink-0 text-curry" />
              <span>{userSuccess}</span>
            </div>
          )}

          {showAddUser && (
            <form
              onSubmit={handleAddUser}
              className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#120E0A] p-4"
            >
              <p className="text-xs font-semibold text-ink">Create New User</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-white/10 bg-[#16120E] px-3 py-2 text-xs text-ink focus:border-chili focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="user@gmail.com"
                  className="w-full rounded-xl border border-white/10 bg-[#16120E] px-3 py-2 text-xs text-ink focus:border-chili focus:outline-none"
                />
              </div>
              <div className="relative">
                <input
                  type={showNewUserPassword ? "text" : "password"}
                  required
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Strong password (8+ chars, upper, lower, number, symbol)"
                  className="w-full rounded-xl border border-white/10 bg-[#16120E] px-3 py-2 pr-9 text-xs text-ink focus:border-chili focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewUserPassword((prev) => !prev)}
                  aria-label={showNewUserPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-2 text-ink-soft/70 hover:text-ink"
                >
                  {showNewUserPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={userSubmitting}
                className="orange-glow-btn flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {userSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Creating User...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Create User</span>
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-5 max-h-[460px] overflow-y-auto space-y-3 pr-1">
            {loading && !stats ? (
              <p className="text-xs text-ink-soft">Loading accounts...</p>
            ) : !stats || stats.recentUsers.length === 0 ? (
              <p className="text-xs text-ink-soft">No verified user accounts found yet.</p>
            ) : (
              stats.recentUsers.map((u) => (
                <div
                  key={u.id}
                  className="rounded-2xl border border-white/10 bg-[#120E0A]/90 p-3.5"
                >
                  {editingUserId === u.id ? (
                    <form onSubmit={(e) => handleUpdateUser(e, u.id)} className="space-y-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={editUserName}
                          onChange={(e) => setEditUserName(e.target.value)}
                          placeholder="Full Name"
                          className="w-full rounded-lg border border-white/10 bg-[#16120E] px-2.5 py-1.5 text-xs text-ink focus:border-chili focus:outline-none"
                        />
                        <input
                          type="email"
                          required
                          value={editUserEmail}
                          onChange={(e) => setEditUserEmail(e.target.value)}
                          placeholder="Email"
                          className="w-full rounded-lg border border-white/10 bg-[#16120E] px-2.5 py-1.5 text-xs text-ink focus:border-chili focus:outline-none"
                        />
                      </div>
                      <input
                        type="password"
                        value={editUserPassword}
                        onChange={(e) => setEditUserPassword(e.target.value)}
                        placeholder="New password (leave blank to keep unchanged)"
                        className="w-full rounded-lg border border-white/10 bg-[#16120E] px-2.5 py-1.5 text-xs text-ink focus:border-chili focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingUserId(null)}
                          className="rounded-lg border border-white/10 px-3 py-1 text-xs text-ink-soft hover:text-ink"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={userSavingId === u.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-chili px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          {userSavingId === u.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                          <span>Save</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-ink">{u.name}</p>
                          <span
                            className={`inline-block shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              u.lastLoginAt
                                ? "bg-curry/15 text-curry-400"
                                : "bg-white/5 text-ink-soft"
                            }`}
                          >
                            {u.lastLoginAt ? "Logged In" : "Signed Up"}
                          </span>
                        </div>
                        <p className="truncate text-xs text-ink-soft">{u.email}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {u.lastLoginAt
                            ? `Last login: ${new Date(u.lastLoginAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}`
                            : `Joined: ${new Date(u.createdAt).toLocaleDateString("en-IN")}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingUser(u)}
                          aria-label={`Edit ${u.name}`}
                          className="rounded-lg border border-white/10 p-1.5 text-ink-soft transition-colors hover:border-turmeric/40 hover:bg-turmeric/10 hover:text-turmeric"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          disabled={deletingUserId === u.id}
                          aria-label={`Delete ${u.name}`}
                          className="rounded-lg border border-white/10 p-1.5 text-ink-soft transition-colors hover:border-chili/40 hover:bg-chili/10 hover:text-chili disabled:opacity-50"
                        >
                          {deletingUserId === u.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Restaurants List */}
      <div className="glass-card mt-10 rounded-3xl border border-white/10 bg-[#16120E]/85 p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          Manage Restaurants ({restaurants.length})
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {restaurants.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#120E0A]/90 p-4"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{r.name}</p>
                <p className="truncate text-xs text-ink-soft">
                  {r.city} • {r.category}
                  {r.priceForTwo ? ` • ₹${r.priceForTwo} for two` : ""}
                  {r.offer ? ` • ${r.offer}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteRestaurant(r.id, r.name)}
                disabled={deletingId === r.id}
                aria-label={`Delete ${r.name}`}
                className="shrink-0 rounded-xl border border-white/10 p-2 text-ink-soft transition-colors hover:border-chili/40 hover:bg-chili/10 hover:text-chili disabled:opacity-50"
              >
                {deletingId === r.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
