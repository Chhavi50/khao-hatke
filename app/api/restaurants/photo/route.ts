import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Allowlist of known Google photo CDN hostnames to prevent open-redirect abuse.
// Only redirect to these trusted domains.
const ALLOWED_PHOTO_HOSTNAMES = new Set([
  "lh1.googleusercontent.com",
  "lh2.googleusercontent.com",
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
  "places.googleapis.com",
  "maps.googleapis.com",
  "streetviewpixels-pa.googleapis.com",
]);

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
    // The API key is only used server-side in this fetch — never exposed to the browser.
    let url = `https://places.googleapis.com/v1/${name}/media?key=${apiKey}&maxWidthPx=${encodeURIComponent(maxWidthPx)}&skipHttpRedirect=true`;
    if (maxHeightPx) {
      url += `&maxHeightPx=${encodeURIComponent(maxHeightPx)}`;
    }

    const response = await fetch(url, {
      cache: "no-store",
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "(no body)");
      console.warn(`[photo-proxy] Google Photo API ${response.status}: ${errText.substring(0, 200)}`);
      return new NextResponse(`Google Photo API responded with ${response.status}`, {
        status: response.status >= 500 ? 502 : response.status,
      });
    }

    const data = await response.json();
    if (!data.photoUri) {
      console.warn("[photo-proxy] photoUri missing in Google response:", JSON.stringify(data).substring(0, 200));
      return new NextResponse("Photo URL not returned by provider", { status: 502 });
    }

    // Validate that the redirect target is a trusted Google CDN hostname
    // to prevent open-redirect vulnerabilities.
    let redirectHostname: string;
    try {
      redirectHostname = new URL(data.photoUri).hostname;
    } catch {
      return new NextResponse("Invalid photo URL returned by provider", { status: 502 });
    }

    if (!ALLOWED_PHOTO_HOSTNAMES.has(redirectHostname)) {
      console.error(`[photo-proxy] Blocked redirect to untrusted host: ${redirectHostname}`);
      return new NextResponse("Photo URL host is not trusted", { status: 502 });
    }

    return NextResponse.redirect(data.photoUri, {
      status: 307,
      headers: {
        // Cache the final CDN URL in browsers and CDN for 24h.
        // Google's photo URLs typically expire after 24-48h, so this is safe.
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("[GET /api/restaurants/photo] Error proxying photo:", error);
    return new NextResponse("Failed to fetch photo from provider", { status: 502 });
  }
}

