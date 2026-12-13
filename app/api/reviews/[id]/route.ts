import { NextRequest, NextResponse } from "next/server";
import { verifyRequestUserAuthAsync, verifySameOrigin } from "@/lib/user-auth";
import { deleteUserReview, ReviewError, updateUserReview } from "@/lib/db-reviews";

export const dynamic = "force-dynamic";

function handleReviewError(err: unknown) {
  if (err instanceof ReviewError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[reviews/[id] API] Error:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const auth = await verifyRequestUserAuthAsync(request);
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json({ error: "Please sign in to edit a review." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { rating, text } = body as { rating?: unknown; text?: unknown };
    const review = await updateUserReview({
      reviewId: params.id,
      userId: auth.user.id,
      rating,
      text,
    });

    return NextResponse.json({ review }, { status: 200 });
  } catch (err) {
    return handleReviewError(err);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const auth = await verifyRequestUserAuthAsync(request);
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json({ error: "Please sign in to delete a review." }, { status: 401 });
    }

    await deleteUserReview(params.id, auth.user.id);
    return NextResponse.json({ success: true, id: params.id }, { status: 200 });
  } catch (err) {
    return handleReviewError(err);
  }
}
