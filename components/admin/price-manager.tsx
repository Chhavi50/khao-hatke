"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createPriceComparisonAction,
  deletePriceComparisonAction,
  type PriceComparisonInput,
} from "@/app/actions/admin";
import type { DbRestaurant } from "@/lib/db/mappers";
import type { DishPriceComparison, PriceRow } from "@/types";
import {
  Scale,
  PlusCircle,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Loader2,
  ShieldCheck,
  Info,
} from "lucide-react";

const PLATFORMS = ["Direct Dine-In", "Direct Takeaway", "Direct Online", "Platform A", "Platform B"];

const ORDER_TYPES = [
  { value: "dine-in", label: "Dine-In" },
  { value: "delivery", label: "Delivery" },
  { value: "takeaway", label: "Takeaway" },
] as const;

interface Props {
  restaurants: DbRestaurant[];
  initialComparisons: Record<string, DishPriceComparison[]>;
}

export function PriceManager({ restaurants, initialComparisons }: Props) {
  const router = useRouter();
  const [selectedRestId, setSelectedRestId] = useState<string>(restaurants[0]?.id || "");
  const [comparisons, setComparisons] = useState(initialComparisons);

  // New comparison row state
  const [itemName, setItemName] = useState("");
  const [servingSize, setServingSize] = useState("Standard");
  const [platform, setPlatform] = useState("Direct Dine-In");
  const [orderType, setOrderType] = useState<"dine-in" | "delivery" | "takeaway">("dine-in");
  const [itemPrice, setItemPrice] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [packagingFee, setPackagingFee] = useState("0");
  const [taxes, setTaxes] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [discountCode, setDiscountCode] = useState("");
  const [verificationStatus, setVerificationStatus] = useState<
    "verified_manual" | "verified_menu" | "demo_simulated" | "estimated"
  >("verified_manual");
  const [dataSourceType, setDataSourceType] = useState<"admin_entered" | "verified_partner" | "simulated_demo">(
    "admin_entered"
  );
  const [sourceNote, setSourceNote] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedRest = restaurants.find((r) => r.id === selectedRestId);
  const restaurantComparisons = comparisons[selectedRestId] || [];

  // Compute final price automatically
  const base = parseFloat(itemPrice) || 0;
  const del = parseFloat(deliveryFee) || 0;
  const pkg = parseFloat(packagingFee) || 0;
  const tax = parseFloat(taxes) || 0;
  const disc = parseFloat(discount) || 0;
  const computedFinal = Math.max(0, base + del + pkg + tax - disc);

  async function handleAddPrice(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      if (!itemName.trim()) throw new Error("Dish / Item name is required.");
      if (!itemPrice || isNaN(base)) throw new Error("A valid base price is required.");

      const payload: PriceComparisonInput = {
        restaurant_id: selectedRestId,
        item_name: itemName.trim(),
        serving_size: servingSize.trim() || "Standard",
        platform,
        order_type: orderType,
        item_price: base,
        delivery_fee: del,
        packaging_fee: pkg,
        taxes: tax,
        discount: disc,
        discount_code: discountCode.trim() || undefined,
        final_price: computedFinal,
        verification_status: verificationStatus,
        data_source_type: dataSourceType,
        source_note: sourceNote.trim() || undefined,
      };

      const res = await createPriceComparisonAction(payload);
      if (!res.success) throw new Error(res.error || "Failed to add price entry");

      const newRow: PriceRow = {
        platform,
        orderType,
        servingSize,
        itemPrice: base,
        deliveryFee: del,
        platformFee: 0,
        packagingFee: pkg,
        taxes: tax,
        discount: disc,
        discountCode: discountCode.trim() || undefined,
        finalPrice: computedFinal,
        isAvailable: true,
        verificationStatus,
        lastUpdated: new Date().toISOString(),
        sourceNote: sourceNote.trim() || undefined,
      };

      setComparisons((prev) => {
        const currentList = prev[selectedRestId] || [];
        const existingGroup = currentList.find((g) => g.itemName.toLowerCase() === itemName.trim().toLowerCase());
        if (existingGroup) {
          return {
            ...prev,
            [selectedRestId]: currentList.map((g) =>
              g.itemName.toLowerCase() === itemName.trim().toLowerCase()
                ? { ...g, rows: [...g.rows, newRow] }
                : g
            ),
          };
        } else {
          return {
            ...prev,
            [selectedRestId]: [
              ...currentList,
              { itemName: itemName.trim(), servingSize, rows: [newRow] },
            ],
          };
        }
      });

      setItemPrice("");
      setDeliveryFee("0");
      setPackagingFee("0");
      setTaxes("0");
      setDiscount("0");
      setDiscountCode("");
      setSuccessMsg(`Price record for "${itemName}" added successfully!`);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to record price.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Integrity Policy Alert */}
      <div className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-4 text-xs text-sky-200">
        <div className="flex items-center gap-2 font-semibold text-sky-300 mb-1">
          <ShieldCheck className="h-4 w-4" />
          <span>Price Data Integrity Standard</span>
        </div>
        <p className="opacity-80 leading-relaxed text-[11px]">
          Khao Hatke strictly distinguishes between <strong>Admin-Entered Verified Prices</strong>,{" "}
          <strong>Verified Partner Feeds</strong>, and <strong>Demonstration / Simulated Estimates</strong>.
          Never mark an unverified estimate as a verified live price.
        </p>
      </div>

      {/* Restaurant Selector */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400">
            Select Restaurant:
          </label>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure order options, fee breakdowns, and comparisons for this venue.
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
        {/* Left Column: Form to Add Price Entry */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
            Record Price Entry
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

          <form onSubmit={handleAddPrice} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-stone-300">Dish / Meal Name *</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Signature Truffle Burger"
                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-300">Platform / Channel</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300">Order Channel</label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as any)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  {ORDER_TYPES.map((ot) => (
                    <option key={ot.value} value={ot.value}>
                      {ot.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-300">Base Price (₹) *</label>
                <input
                  type="number"
                  required
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="350"
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300">Delivery Fee (₹)</label>
                <input
                  type="number"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-300">Packaging Fee (₹)</label>
                <input
                  type="number"
                  value={packagingFee}
                  onChange={(e) => setPackagingFee(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300">Discount (₹)</label>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Calculated Final Price Banner */}
            <div className="rounded-xl border border-orange-500/30 bg-orange-950/20 p-3 flex items-center justify-between">
              <span className="text-xs text-orange-200">Computed Final Cost:</span>
              <span className="text-base font-bold text-orange-400">₹{computedFinal}</span>
            </div>

            {/* Verification Classification */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-300">Verification Status</label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as any)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="verified_manual">Verified Manual</option>
                  <option value="verified_menu">Verified Menu</option>
                  <option value="demo_simulated">Demo Simulated</option>
                  <option value="estimated">Estimated</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300">Data Source</label>
                <select
                  value={dataSourceType}
                  onChange={(e) => setDataSourceType(e.target.value as any)}
                  className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="admin_entered">Admin-Entered</option>
                  <option value="verified_partner">Verified Partner</option>
                  <option value="simulated_demo">Simulated Demo</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300">Source Note / Receipt Reference</label>
              <input
                type="text"
                value={sourceNote}
                onChange={(e) => setSourceNote(e.target.value)}
                placeholder="e.g. Verified from in-store menu card Oct 2026"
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
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" />
                  <span>Add Comparison Entry</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Existing Comparison Records */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-800 bg-[#16120e] p-6">
          <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-3 mb-4">
            Comparison Breakdowns for {selectedRest?.name}
          </h2>

          {restaurantComparisons.length === 0 ? (
            <div className="py-12 text-center text-stone-500">
              <Scale className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs">No price comparisons entered for this venue yet.</p>
              <p className="text-[11px] text-stone-600">Use the form on the left to add verified or estimated prices.</p>
            </div>
          ) : (
            <div className="space-y-6 max-h-[600px] overflow-y-auto pr-1">
              {restaurantComparisons.map((dish) => (
                <div key={dish.itemName} className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                    <h3 className="font-bold text-sm text-white">{dish.itemName}</h3>
                    <span className="text-[11px] text-stone-400">Serving: {dish.servingSize}</span>
                  </div>

                  <div className="space-y-2">
                    {dish.rows.map((row, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 text-xs rounded-lg bg-stone-900/80 px-3 py-2 border border-stone-800/50"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-200">{row.platform}</p>
                          <p className="text-[10px] text-stone-400">
                            {row.orderType} • Base: ₹{row.itemPrice}
                            {row.deliveryFee ? ` + Del ₹${row.deliveryFee}` : ""}
                            {row.packagingFee ? ` + Pkg ₹${row.packagingFee}` : ""}
                            {row.discount ? ` - Disc ₹${row.discount}` : ""}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-bold text-sm text-orange-400">₹{row.finalPrice}</p>
                          <span className="inline-block rounded px-1.5 py-0.2 text-[9px] font-mono text-stone-400 bg-stone-800">
                            {row.verificationStatus}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
