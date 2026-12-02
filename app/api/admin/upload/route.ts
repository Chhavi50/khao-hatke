import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkRequestAdminAuth } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    // 1. Authorization check: require signed admin session cookie (or Supabase admin if configured)
    const adminAuth = checkRequestAdminAuth(request);
    if (!adminAuth.authenticated) {
      if (!isSupabaseConfigured()) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const supabase = createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable" }, { status: 500 });
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
      }
    }

    // 2. Parse form data
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        { error: `Unsupported image format (${file.type}). Please use JPEG, PNG, or WebP.` },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: `File too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum size is 5 MB.` },
        { status: 400 }
      );
    }

    // 3. Upload to Supabase Storage if configured
    const client = createAdminClient() || createServerSupabaseClient();
    if (!client) {
      return NextResponse.json(
        {
          error: "Supabase is not configured yet in .env.local. You can paste an image URL directly.",
        },
        { status: 503 }
      );
    }

    const fileExt = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `restaurants/${fileName}`;

    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await client.storage
      .from("restaurant-images")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("[upload API] Supabase storage error:", uploadError);
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 502 }
      );
    }

    const { data: publicUrlData } = client.storage
      .from("restaurant-images")
      .getPublicUrl(filePath);

    return NextResponse.json(
      {
        url: publicUrlData.publicUrl,
        filePath,
        fileName: file.name,
        size: file.size,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[POST /api/admin/upload] Internal Error:", error);
    return NextResponse.json({ error: "Image upload failed unexpectedly" }, { status: 500 });
  }
}
