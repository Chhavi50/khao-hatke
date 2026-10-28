import { createClient } from "@supabase/supabase-js";
import {
  isSupabaseAdminConfigured,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  isSupabaseConfigured,
  SUPABASE_ANON_KEY,
} from "./config";

/**
 * Creates an administrative Supabase client using the Service Role Key.
 * NEVER expose or invoke this on the client-side.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient must never be called from client-side code.");
  }

  if (isSupabaseAdminConfigured()) {
    return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  // If service role key is not yet set, fall back to anon key if configured
  if (isSupabaseConfigured()) {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return null;
}
