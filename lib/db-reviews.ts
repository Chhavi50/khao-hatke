import crypto from "node:crypto";
import { getCollection, getRestaurantsCollection, isMongoConfigured, sanitizeMongoError, withTimeout } from "@/lib/mongodb";
import type { Review } from "@/types";

export class ReviewError extends Error {
  constructor(message: string, readonly status: number = 400) {
    super(message);
    this.name = "ReviewError";
  }
}

let reviewsIndexCreated = false;

async function getReviewsCollection() {
  if (!isMongoConfigured()) {
    throw new ReviewError("Database is not configured.", 503);
  }
  const col = await withTimeout(getCollection<Review & Record<string, unknown>>("reviews"), 4000);
  if (!reviewsIndexCreated) {
    reviewsIndexCreated = true;
    Promise.all([
      col.createIndex({ id: 1 }, { unique: true, sparse: true }),
      col.createIndex({ restaurantId: 1, date: -1 }),
      col.createIndex({ userId: 1 }),
    ]).catch((err) => {
      console.warn("[MongoDB] Reviews index warning:", sanitizeMongoError(err));
    });
  }
  return col;
}

function cleanReviewDoc(doc: Record<string, unknown>): Review {
  const { _id, ...rest } = doc;
  return {
    id: (rest.id as string) || String(_id),
    restaurantId: String(rest.restaurantId || ""),
    userId: typeof rest.userId === "string" ? rest.userId : undefined,
    author: typeof rest.author === "string" ? rest.author : "Customer",
    rating: typeof rest.rating === "number" ? rest.rating : 0,
    text: typeof rest.text === "string" ? rest.text : "",
    date: typeof rest.date === "string" ? rest.date : "",
    createdAt: typeof rest.createdAt === "string" ? rest.createdAt : undefined,
    updatedAt: typeof rest.updatedAt === "string" ? rest.updatedAt : undefined,
  };
}

export async function listReviewsForRestaurant(restaurantId: string): Promise<Review[]> {
  if (!restaurantId || !isMongoConfigured()) return [];
  const col = await getReviewsCollection();
  const docs = await col.find({ restaurantId }).sort({ createdAt: -1, date: -1 }).toArray();
  return docs.map((d) => cleanReviewDoc(d as unknown as Record<string, unknown>));
}

export function validateReviewInput(rating: unknown, text: unknown): { rating: number; text: string } {
  const parsedRating = Number(rating);
  if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    throw new ReviewError("Rating must be a number between 1 and 5.");
  }
  const normalizedRating = Math.round(parsedRating * 10) / 10;

  if (typeof text !== "string" || text.trim().length < 5) {
    throw new ReviewError("Review text must be at least 5 characters.");
  }
  if (text.trim().length > 1000) {
    throw new ReviewError("Review text must be 1000 characters or fewer.");
  }

  return { rating: normalizedRating, text: text.trim() };
}

export async function createUserReview(params: {
  restaurantId: string;
  userId: string;
  author: string;
  rating: unknown;
  text: unknown;
}): Promise<Review> {
  const restaurantId = params.restaurantId.trim();
  if (!restaurantId) {
    throw new ReviewError("Restaurant ID is required.");
  }

  const restCol = await withTimeout(getRestaurantsCollection(), 3000);
  const rest = await restCol.findOne({ $or: [{ id: restaurantId }, { slug: restaurantId }] });
  if (!rest) {
    throw new ReviewError("Restaurant not found.", 404);
  }

  const validated = validateReviewInput(params.rating, params.text);
  const now = new Date();
  const doc: Review = {
    id: `rv_${crypto.randomUUID()}`,
    restaurantId: rest.id,
    userId: params.userId,
    author: params.author.trim() || "Customer",
    rating: validated.rating,
    text: validated.text,
    date: now.toISOString().slice(0, 10),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const col = await getReviewsCollection();
  await col.insertOne({ ...doc });
  return doc;
}

export async function updateUserReview(params: {
  reviewId: string;
  userId: string;
  rating: unknown;
  text: unknown;
}): Promise<Review> {
  const col = await getReviewsCollection();
  const existing = await col.findOne({ id: params.reviewId });
  if (!existing) {
    throw new ReviewError("Review not found.", 404);
  }

  if (!existing.userId || existing.userId !== params.userId) {
    throw new ReviewError("You can only modify your own reviews.", 403);
  }

  const validated = validateReviewInput(params.rating, params.text);
  const updatedAt = new Date().toISOString();

  await col.updateOne(
    { id: params.reviewId, userId: params.userId },
    {
      $set: {
        rating: validated.rating,
        text: validated.text,
        updatedAt,
      },
    }
  );

  const updated = await col.findOne({ id: params.reviewId });
  if (!updated) {
    throw new ReviewError("Review not found.", 404);
  }
  return cleanReviewDoc(updated as unknown as Record<string, unknown>);
}

export async function deleteUserReview(reviewId: string, userId: string): Promise<boolean> {
  const col = await getReviewsCollection();
  const existing = await col.findOne({ id: reviewId });
  if (!existing) {
    throw new ReviewError("Review not found.", 404);
  }

  if (!existing.userId || existing.userId !== userId) {
    throw new ReviewError("You can only delete your own reviews.", 403);
  }

  const res = await col.deleteOne({ id: reviewId, userId });
  return res.deletedCount > 0;
}
