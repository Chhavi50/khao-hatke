import { createClient } from "@supabase/supabase-js";
import {
  isSupabaseAdminConfigured,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
} from "./config";

/**
 * Creates an administrative Supabase client using the Service Role Key.
 * NEVER expose or invoke this on the client-side.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient must never be called from client-side code.");
  }

  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
