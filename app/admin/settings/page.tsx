import { SettingsManager } from "@/components/admin/settings-manager";
import { isSupabaseConfigured, isSupabaseAdminConfigured, SUPABASE_URL } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const isConfigured = isSupabaseConfigured();
  const isAdminConfigured = isSupabaseAdminConfigured();
  const hasUrl = Boolean(SUPABASE_URL);

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-800 pb-5">
        <h1 className="font-display text-2xl font-bold text-white">System &amp; Supabase Settings</h1>
        <p className="mt-1 text-xs text-stone-400">
          Verify database connection, review setup instructions, and manage environment credentials.
        </p>
      </div>

      <SettingsManager
        isConfigured={isConfigured}
        isAdminConfigured={isAdminConfigured}
        hasUrl={hasUrl}
      />
    </div>
  );
}
