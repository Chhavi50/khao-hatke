import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_URL, SUPABASE_ANON_KEY } from "./config";

/**
 * Public Supabase client for reading publicly accessible tables
 * (such as published restaurants, active deals, menu items).
 * Does not depend on next/headers or cookies, ensuring it can safely
 * be bundled across server and client boundaries without Next.js errors.
 */
export function getPublicSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
