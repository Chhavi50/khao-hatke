"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createDealAction, deleteDealAction, type DealInput } from "@/app/actions/admin";
import type { DbRestaurant } from "@/lib/db/mappers";
import type { Deal } from "@/types";
import {
  Sparkles,
  PlusCircle,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Calendar,
  Tag,
} from "lucide-react";

interface Props {
  restaurants: DbRestaurant[];
  initialDeals: Deal[];
}

export function DealManager({ restaurants, initialDeals }: Props) {
  const router = useRouter();
  const [deals, setDeals] = useState<Deal[]>(initialDeals);

  // New deal state
  const [restaurantId, setRestaurantId] = useState(restaurants[0]?.id || "");
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("Direct");
  const [discountType, setDiscountType] = useState<"flat" | "percentage" | "bogo" | "custom">("flat");
  const [originalPrice, setOriginalPrice] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [terms, setTerms] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const now = new Date().getTime();

  async function handleAddDeal(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      if (!title.trim()) throw new Error("Deal title is required.");
      if (!restaurantId) throw new Error("Please select a restaurant.");

      const orig = originalPrice ? parseFloat(originalPrice) : undefined;
      const curr = currentPrice ? parseFloat(currentPrice) : undefined;

      const payload: DealInput = {
        restaurant_id: restaurantId,
        title: title.trim(),
        platform,
        discount_type: discountType,
        original_price: orig,
        current_price: curr,
        coupon_code: couponCode.trim() || undefined,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
        status: "active",
        terms: terms.trim() || undefined,
      };

      const res = await createDealAction(payload);
      if (!res.success) throw new Error(res.error || "Failed to create deal");

      const newDeal: Deal = {
        id: res.deal?.id || `d_${Date.now()}`,
        restaurantId,
        title: payload.title,
        platform: payload.platform || "Direct",
        originalPrice: orig || 0,
        currentPrice: curr || 0,
        expiresAt: payload.expires_at || new Date(Date.now() + 30 * 86400000).toISOString(),
      };

      setDeals((prev) => [newDeal, ...prev]);
      setTitle("");
      setOriginalPrice("");
      setCurrentPrice("");
      setCouponCode("");
      setTerms("");
      setSuccessMsg(`Deal "${newDeal.title}" created successfully!`);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create deal");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to remove this deal?")) return;

    startTransition(async () => {
      const res = await deleteDealAction(id);
      if (res.success) {
        setDeals((prev) => prev.filter((d) => d.id !== id));
        router.refresh();
      } else {
        alert(res.error || "Failed to delete deal");
      }
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Column: Create Deal Form */}
      <div className="lg:col-span-5 rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Create New Offer / Deal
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

        <form onSubmit={handleAddDeal} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-stone-300">Assign to Restaurant *</label>
            <select
              required
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Deal Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Flat 30% OFF on Weekend Brunches"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-300">Platform</label>
              <input
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="Direct Dine-in / App"
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300">Coupon Code</label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="HATKE30"
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs font-mono text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-300">Original Price (₹)</label>
              <input
                type="number"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="800"
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300">Deal Price (₹)</label>
              <input
                type="number"
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
                placeholder="560"
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Expiry Date</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Terms &amp; Conditions</label>
            <input
              type="text"
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="Valid on billing above ₹500, dine-in only."
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Publishing Deal...</span>
              </>
            ) : (
              <>
                <PlusCircle className="h-4 w-4" />
                <span>Publish Deal</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right Column: Existing Deals Table */}
      <div className="lg:col-span-7 rounded-2xl border border-stone-800 bg-[#16120e] p-6">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-3 mb-4">
          All Active &amp; Scheduled Deals ({deals.length})
        </h2>

        {deals.length === 0 ? (
          <div className="py-12 text-center text-stone-500">
            <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-xs">No deals created yet.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {deals.map((deal) => {
              const rest = restaurants.find((r) => r.id === deal.restaurantId);
              const isExpired = deal.expiresAt && new Date(deal.expiresAt).getTime() < now;

              return (
                <div
                  key={deal.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/40 p-4 hover:bg-stone-900/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-xs text-white truncate">{deal.title}</h3>
                      {isExpired ? (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.2 text-[9px] font-semibold text-rose-300">
                          Expired
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[9px] font-semibold text-emerald-300">
                          Active
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-[11px] text-stone-400">
                      Restaurant: <strong className="text-stone-200">{rest?.name || deal.restaurantId}</strong> •{" "}
                      {deal.platform}
                    </p>

                    <div className="mt-1 flex items-center gap-3 text-[10px] text-stone-500">
                      {deal.originalPrice && deal.currentPrice ? (
                        <span>
                          ₹{deal.currentPrice} <del className="text-stone-600">₹{deal.originalPrice}</del> (Save ₹
                          {deal.originalPrice - deal.currentPrice})
                        </span>
                      ) : null}
                      {deal.expiresAt && (
                        <span>Expires: {new Date(deal.expiresAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    title="Delete deal"
                    disabled={isPending}
                    onClick={() => handleDelete(deal.id)}
                    className="p-1.5 text-stone-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
