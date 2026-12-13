"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, UserRound, Eye, EyeOff, Loader2, AlertCircle, Check } from "lucide-react";
import { csrfHeaders } from "@/lib/csrf-client";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role?: "customer";
  createdAt?: string;
}

interface AuthPanelProps {
  initialMode?: "login" | "signup";
  redirectTo?: string;
  onSuccess?: (user: AuthUser) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeRedirectPath(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return undefined;
  }
  return trimmed;
}

function validateStrongPasswordClient(pw: string): string | null {
  if (pw.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(pw)) return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Password must include at least one lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Password must include at least one number.";
  return null;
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
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const safeRedirect = sanitizeRedirectPath(redirectTo);

  function switchMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (mode === "signup") {
      if (name.trim().length < 2) {
        setErrorMessage("Please enter your full name (at least 2 characters).");
        return;
      }
      const pwErr = validateStrongPasswordClient(password);
      if (pwErr) {
        setErrorMessage(pwErr);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }
    } else if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsLoading(true);

    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? { name: name.trim(), email: trimmedEmail, password, confirmPassword }
          : { email: trimmedEmail, password, rememberMe };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: csrfHeaders({ "Content-Type": "application/json" }),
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

      window.dispatchEvent(new Event("khao-auth-change"));
      onSuccess?.(data.user);

      if (safeRedirect) {
        setTimeout(() => {
          router.push(safeRedirect);
          router.refresh();
        }, 350);
      } else {
        router.refresh();
      }
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  const alternateHref =
    mode === "login"
      ? safeRedirect
        ? `/signup?redirect=${encodeURIComponent(safeRedirect)}`
        : "/signup"
      : safeRedirect
      ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
      : "/login";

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
          Login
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
          Sign Up
        </button>
      </div>

      <div className="mt-6">
        <h2 className="font-display text-xl font-bold text-ink">
          {mode === "login" ? "Welcome back" : "Create your Khao Hatke account"}
        </h2>
        <p className="mt-1 text-xs text-ink-soft">
          {mode === "login"
            ? "Sign in to sync your saved favorites and customer reviews."
            : "Join Khao Hatke to save favorite spots and share honest reviews."}
        </p>
      </div>

      {errorMessage && (
        <div role="alert" className="mt-5 flex items-center gap-2.5 rounded-xl border border-chili/40 bg-chili/10 p-3.5 text-xs text-chili">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div role="status" className="mt-5 flex items-center gap-2.5 rounded-xl border border-curry/40 bg-curry/10 p-3.5 text-xs text-curry-light">
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        {mode === "signup" && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-ink">
              Full Name
            </label>
            <div className="relative mt-1.5">
              <UserRound className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
              <input
                id="auth-name"
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={80}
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
              name="email"
              type="email"
              required
              autoComplete="email"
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
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Min 8 chars, upper, lower & number" : "Enter your password"}
              className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-10 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-2.5 text-ink-soft/60 hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {mode === "signup" && (
            <p className="mt-1 text-[11px] text-ink-soft/75">
              Must be at least 8 characters with uppercase, lowercase, and a number.
            </p>
          )}
        </div>

        {mode === "signup" ? (
          <div>
            <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-ink">
              Confirm Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
              <input
                id="auth-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-white/10 bg-[#120E0A] pl-10 pr-10 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-3 top-2.5 text-ink-soft/60 hover:text-ink"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-ink-soft cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#120E0A] accent-chili"
              />
              <span>Remember me for 30 days</span>
            </label>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="orange-glow-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-glow-orange transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{mode === "signup" ? "Creating account..." : "Signing in..."}</span>
            </>
          ) : (
            <span>{mode === "signup" ? "Create Account" : "Sign In"}</span>
          )}
        </button>
      </form>

      <div className="mt-5 border-t border-white/10 pt-4 text-center text-xs text-ink-soft">
        {mode === "login" ? (
          <p>
            Don&apos;t have an account?{" "}
            <Link href={alternateHref} className="font-semibold text-chili hover:underline">
              Sign Up
            </Link>
          </p>
        ) : (
          <p>
            Already have an account?{" "}
            <Link href={alternateHref} className="font-semibold text-chili hover:underline">
              Sign In
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
