"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Lock, Mail, AlertCircle, ArrowLeft, Check } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      setSuccess(true);
      // Hard navigation ensures browser sends fresh session cookie and bypasses stale client cache
      setTimeout(() => {
        window.location.href = "/admin";
      }, 300);
    } catch (err) {
      setErrorMessage((err as Error).message);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-4 text-xs text-ink-soft hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Khao Hatke
          </Link>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-chili to-amber-500 shadow-glow-orange">
            <Lock className="h-6 w-6 text-white" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Admin Console
          </h1>
          <p className="mt-2 text-xs text-ink-soft">
            Sign in with authorized administrator credentials to manage restaurants.
          </p>
        </div>

        <div className="mt-8 rounded-3xl border border-white/10 bg-[#16120E]/90 p-8 shadow-card backdrop-blur-xl">
          {errorMessage && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-chili/40 bg-chili/10 p-3.5 text-xs text-chili">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-curry/40 bg-curry/10 p-3.5 text-xs text-curry-light">
              <Check className="h-4 w-4 shrink-0" />
              <span>Authenticated! Redirecting to dashboard...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} method="POST" action="#" className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-ink">Admin Email</label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@khaohatke.com"
                  className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Password</label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || success}
              className="orange-glow-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
            >
              {isLoading || success ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{success ? "Redirecting to Dashboard..." : "Verifying Credentials..."}</span>
                </>
              ) : (
                <span>Sign In to Dashboard</span>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-[11px] text-ink-soft/60">
            Protected by server-side signed session cookies and login rate-limiting.
          </p>
        </div>
      </div>
    </div>
  );
}
