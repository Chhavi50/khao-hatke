"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ShieldCheck, Lock, Mail, AlertTriangle, ArrowRight, Loader2 } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isConfigured = isSupabaseConfigured();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (!isConfigured) {
        // Local preview bypass when Supabase env vars are not set
        router.push("/admin");
        return;
      }

      const supabase = createClient();
      if (!supabase) {
        setError("Supabase client is not available.");
        return;
      }

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (data?.user) {
        // Verify user role
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

        if (profile?.role !== "admin") {
          await supabase.auth.signOut();
          setError("Access denied: Your account does not have administrator privileges.");
          return;
        }

        router.push("/admin");
        router.refresh();
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError("An unexpected error occurred during login.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-stone-800 bg-[#16120e] p-8 shadow-2xl backdrop-blur-md">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/30">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Administrator Access</h1>
          <p className="mt-1 text-xs text-stone-400">
            Sign in to manage restaurants, menus, prices, and deals.
          </p>
        </div>

        {/* Database notice if unconfigured */}
        {!isConfigured && (
          <div className="mt-6 rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Development Mode Active</span>
            </div>
            <p className="mt-1 text-amber-200/80 leading-relaxed text-[11px]">
              Supabase credentials are not configured yet in <code>.env.local</code>. You can click <strong>&quot;Enter Admin Preview&quot;</strong> below to explore and test the dashboard UI.
            </p>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-300">Email Address</label>
            <div className="relative mt-1">
              <input
                type="email"
                required={isConfigured}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@khaohatke.com"
                className="w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 pl-10 text-sm text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Password</label>
            <div className="relative mt-1">
              <input
                type="password"
                required={isConfigured}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 pl-10 text-sm text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-500" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-950/50 transition-all hover:brightness-110 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : isConfigured ? (
              <>
                <span>Sign in as Admin</span>
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <span>Enter Admin Preview</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-stone-800/80 pt-4 text-center">
          <Link href="/" className="text-xs text-stone-400 hover:text-stone-200">
            ← Return to Khao Hatke Website
          </Link>
        </div>
      </div>
    </div>
  );
}
