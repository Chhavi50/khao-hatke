"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, Shield } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        throw new Error(data.error || "Invalid admin credentials.");
      }

      window.location.href = "/admin";
    } catch (err) {
      setErrorMessage((err as Error).message);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="text-center">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Khao Hatke</span>
          </Link>

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-chili to-amber-500 shadow-glow-orange">
            <Shield className="h-6 w-6 text-white" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Admin Console
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-ink-soft">
            Sign in with your administrator email to view logged-in accounts and manage restaurants.
          </p>
        </div>

        <div className="mt-8 rounded-3xl border border-white/10 bg-[#16120E]/90 p-6 sm:p-8 shadow-card backdrop-blur-xl">
          {errorMessage && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-chili/40 bg-chili/10 p-3.5 text-xs text-chili-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-chili" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-ink">
                Admin Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@khaohatke.com"
                  className="w-full rounded-xl border border-white/10 bg-[#120E0A] py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-ink">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl border border-white/10 bg-[#120E0A] py-2.5 pl-10 pr-10 text-sm text-ink placeholder:text-ink-soft/40 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-2.5 text-ink-soft/70 hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="orange-glow-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <span>Sign In to Admin Panel</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
