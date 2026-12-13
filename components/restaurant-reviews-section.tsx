"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, Star, Loader2 } from "lucide-react";
import { ReviewCard } from "@/components/review-card";
import type { AuthUser } from "@/components/auth-panel";
import type { Review } from "@/types";
import { csrfHeaders } from "@/lib/csrf-client";

interface RestaurantReviewsSectionProps {
  restaurantId: string;
  restaurantSlug: string;
  initialReviews: Review[];
}

export function RestaurantReviewsSection({
  restaurantId,
  restaurantSlug,
  initialReviews,
}: RestaurantReviewsSectionProps) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editText, setEditText] = useState("");

  const loadUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { authenticated?: boolean; user?: AuthUser | null };
        setAuthUser(data.authenticated && data.user ? data.user : null);
      }
    } catch {
      // Ignore transient auth check error
    }
  }, []);

  useEffect(() => {
    void loadUser();
    window.addEventListener("khao-auth-change", loadUser);
    return () => window.removeEventListener("khao-auth-change", loadUser);
  }, [loadUser]);

  async function handleCreateReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (text.trim().length < 5) {
      setError("Please write at least 5 characters for your review.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: csrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ restaurantId, rating, text: text.trim() }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (!res.ok || !data.review) {
        throw new Error(data.error || "Failed to post review.");
      }
      setReviews((prev) => [data.review!, ...prev]);
      setText("");
      setRating(5);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateReview(id: string) {
    setError(null);
    if (editText.trim().length < 5) {
      setError("Review text must be at least 5 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: csrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ rating: editRating, text: editText.trim() }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (!res.ok || !data.review) {
        throw new Error(data.error || "Failed to update review.");
      }
      setReviews((prev) => prev.map((r) => (r.id === id ? data.review! : r)));
      setEditingId(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteReview(id: string) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: csrfHeaders(),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete review.");
      }
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const redirectTarget = `/restaurants/${restaurantSlug || restaurantId}`;

  return (
    <div className="space-y-4">
      {/* Write a review box */}
      {authUser ? (
        <form
          onSubmit={handleCreateReview}
          className="rounded-2xl border border-white/10 bg-[#16120E]/85 p-4 backdrop-blur-md space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink">
              Review as <span className="text-amber-400">{authUser.name}</span>
            </p>
            <div className="flex items-center gap-1" role="group" aria-label="Select rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-0.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-4 w-4 ${
                      star <= rating ? "fill-amber-400 text-amber-400" : "text-stone-500"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Share your honest experience about the food, portions, or pricing..."
            className="w-full rounded-xl border border-white/10 bg-[#120E0A] px-3 py-2 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none"
          />

          {error && <p className="text-xs text-chili">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="orange-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Post Review</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#16120E]/75 p-4">
          <p className="text-xs text-ink-soft">
            Sign in to post a review tied to your Khao Hatke account.
          </p>
          <Link
            href={`/login?redirect=${encodeURIComponent(redirectTarget)}`}
            className="orange-glow-btn rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-glow-orange"
          >
            Sign in to Review
          </Link>
        </div>
      )}

      {/* Existing reviews list */}
      {reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((r) => {
            const isOwner = Boolean(authUser && r.userId && r.userId === authUser.id);
            const isEditing = editingId === r.id;

            if (isEditing) {
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-amber-500/30 bg-[#18130E]/90 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-300">Edit your review</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setEditRating(star)}
                          className="p-0.5"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              star <= editRating ? "fill-amber-400 text-amber-400" : "text-stone-500"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={2}
                    maxLength={1000}
                    className="w-full rounded-xl border border-white/10 bg-[#120E0A] px-3 py-2 text-sm text-ink focus:border-amber-500 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-ink-soft hover:text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleUpdateReview(r.id)}
                      className="orange-glow-btn rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={r.id} className="relative">
                <ReviewCard review={r} />
                {isOwner && (
                  <div className="mt-1.5 flex justify-end gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(r.id);
                        setEditRating(Math.round(r.rating));
                        setEditText(r.text);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-soft hover:text-amber-300"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleDeleteReview(r.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-soft hover:text-chili"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-8 text-center text-sm text-ink-soft">
          <p>No customer reviews logged in Khao Hatke for this venue yet.</p>
        </div>
      )}
    </div>
  );
}
