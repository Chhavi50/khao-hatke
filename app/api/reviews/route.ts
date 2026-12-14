import { NextRequest, NextResponse } from "next/server";
import { verifyRequestUserAuthAsync, verifySameOrigin } from "@/lib/user-auth";
import {
  createUserReview,
  listReviewsForRestaurant,
  ReviewError,
} from "@/lib/db-reviews";

export const dynamic = "force-dynamic";

function handleReviewError(err: unknown) {
  if (err instanceof ReviewError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[reviews API] Error:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const restaurantId = searchParams.get("restaurantId")?.trim() || "";
    if (!restaurantId) {
      return NextResponse.json({ error: "restaurantId is required" }, { status: 400 });
    }
    const reviews = await listReviewsForRestaurant(restaurantId);
    return NextResponse.json({ reviews }, { status: 200 });
  } catch (err) {
    return handleReviewError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const auth = await verifyRequestUserAuthAsync(request);
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json({ error: "Please sign in to post a review." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { restaurantId, rating, text } = body as {
      restaurantId?: unknown;
      rating?: unknown;
      text?: unknown;
    };

    if (typeof restaurantId !== "string" || !restaurantId.trim()) {
      return NextResponse.json({ error: "restaurantId is required." }, { status: 400 });
    }

    const review = await createUserReview({
      restaurantId,
      userId: auth.user.id,
      author: auth.user.name,
      rating,
      text,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return handleReviewError(err);
  }
}
