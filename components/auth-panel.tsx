"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, UserRound, Eye, EyeOff, Loader2, AlertCircle, Check } from "lucide-react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthPanelProps {
  initialMode?: "login" | "signup";
  redirectTo?: string;
  onSuccess?: (user: AuthUser) => void;
}

export function AuthPanel({
  initialMode = "login",
  redirectTo,
  onSuccess,
}: AuthPanelProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function switchMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: AuthUser;
      };

      if (!res.ok || !data.user) {
        throw new Error(data.error || "Authentication failed. Please check your details.");
      }

      setSuccessMessage(
        mode === "signup"
          ? `Welcome to Khao Hatke, ${data.user.name}!`
          : `Signed in as ${data.user.name}`
      );

      // Notify Navbar and other client listeners immediately
      window.dispatchEvent(new Event("khao-auth-change"));
      onSuccess?.(data.user);

      if (redirectTo) {
        setTimeout(() => {
          router.push(redirectTo);
          router.refresh();
        }, 450);
      } else {
        router.refresh();
      }
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-[#16120E]/90 p-6 sm:p-8 shadow-card backdrop-blur-xl">
      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-[#100C09] p-1">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={`rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === "login"
              ? "bg-gradient-to-r from-chili to-amber-500 text-white shadow-glow-orange"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === "signup"
              ? "bg-gradient-to-r from-chili to-amber-500 text-white shadow-glow-orange"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          Create Account
        </button>
      </div>

      <div className="mt-6">
        <h2 className="font-display text-xl font-bold text-ink">
          {mode === "login" ? "Welcome back" : "Create your Food Passport"}
        </h2>
        <p className="mt-1 text-xs text-ink-soft">
          {mode === "login"
            ? "Sign in to sync your saved favorites across sessions."
            : "Save your favorite spots and access them anytime."}
        </p>
      </div>

      {errorMessage && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-chili/40 bg-chili/10 p-3.5 text-xs text-chili">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-curry/40 bg-curry/10 p-3.5 text-xs text-curry-light">
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === "signup" && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-ink">
              Full Name
            </label>
            <div className="relative mt-1.5">
              <UserRound className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-semibold text-ink">
            Email Address
          </label>
          <div className="relative mt-1.5">
            <Mail className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-xs font-semibold text-ink">
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Minimum 6 characters" : "••••••••"}
              className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-10 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-2.5 text-ink-soft/60 hover:text-ink"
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
              <span>{mode === "signup" ? "Creating Account..." : "Signing In..."}</span>
            </>
          ) : (
            <span>{mode === "signup" ? "Create Account" : "Sign In"}</span>
          )}
        </button>
      </form>
    </div>
  );
}
