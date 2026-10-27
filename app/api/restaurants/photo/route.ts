import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name");
  const maxWidthPx = searchParams.get("maxWidthPx") || "800";
  const maxHeightPx = searchParams.get("maxHeightPx");

  if (!name || !name.startsWith("places/")) {
    return new NextResponse("Invalid photo resource name", { status: 400 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) {
    // Return a 404 so caller can fall back to standard illustration/Unsplash photo
    return new NextResponse("Google Places API key not configured", { status: 404 });
  }

  try {
    let url = `https://places.googleapis.com/v1/${name}/media?key=${apiKey}&maxWidthPx=${encodeURIComponent(maxWidthPx)}&skipHttpRedirect=true`;
    if (maxHeightPx) {
      url += `&maxHeightPx=${encodeURIComponent(maxHeightPx)}`;
    }

    const response = await fetch(url, {
      cache: "no-store",
    });

    if (!response.ok) {
      return new NextResponse(`Google Photo API responded with ${response.status}`, {
        status: response.status,
      });
    }

    const data = await response.json();
    if (data.photoUri) {
      return NextResponse.redirect(data.photoUri, {
        status: 307,
        headers: {
          "Cache-Control": "public, max-age=86400, s-maxage=86400",
        },
      });
    }

    return new NextResponse("Photo URL not returned by provider", { status: 502 });
  } catch (error) {
    console.error("[GET /api/restaurants/photo] Error proxying photo:", error);
    return new NextResponse("Failed to fetch photo from provider", { status: 502 });
  }
}
