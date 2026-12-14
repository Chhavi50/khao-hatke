"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { OtpInput } from "@/components/otp-input";

function sanitizeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/";
  }
  return raw;
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    searchParams.get("reset") === "success"
      ? "Password updated! Please sign in with your new password."
      : null
  );

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Invalid email or password.");
      }

      if (data.requiresOtp) {
        setEmail(data.email || email.trim().toLowerCase());
        setCooldown(data.cooldownSeconds ?? 60);
        setStep("otp");
        setSuccessMessage("We sent a 6-digit sign-in code to your email.");
        setIsLoading(false);
        return;
      }

      if (data.user) {
        setUser(data.user);
      }

      const destination = sanitizeRedirect(searchParams.get("redirect"));
      router.push(destination);
      router.refresh();
    } catch (err) {
      setErrorMessage((err as Error).message);
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (otp.length !== 6) {
      setErrorMessage("Please enter the complete 6-digit code.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/verify-login-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Verification failed.");
      }

      if (data.user) {
        setUser(data.user);
      }

      setSuccessMessage("Signed in! Redirecting...");
      const destination = sanitizeRedirect(searchParams.get("redirect"));
      router.push(destination);
      router.refresh();
    } catch (err) {
      setErrorMessage((err as Error).message);
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsResending(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "login" }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not resend code.");
      }

      setOtp("");
      setCooldown(data.cooldownSeconds ?? 60);
      setSuccessMessage("A fresh 6-digit sign-in code has been sent.");
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setIsResending(false);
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
            {step === "credentials" ? (
              <Lock className="h-6 w-6 text-white" />
            ) : (
              <ShieldCheck className="h-6 w-6 text-white" />
            )}
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {step === "credentials" ? "Welcome back" : "Verify your sign-in"}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-ink-soft">
            {step === "credentials"
              ? "Sign in to access your saved restaurants, comparisons, and profile."
              : `Enter the 6-digit code sent to ${email}`}
          </p>
        </div>

        <div className="mt-8 rounded-3xl border border-white/10 bg-[#16120E]/90 p-6 sm:p-8 shadow-card backdrop-blur-xl">
          {errorMessage && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-chili/40 bg-chili/10 p-3.5 text-xs text-chili-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-chili" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-curry/40 bg-curry/10 p-3.5 text-xs text-curry-400">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-curry" />
              <span>{successMessage}</span>
            </div>
          )}

          {step === "credentials" ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label htmlFor="signin-email" className="block text-xs font-semibold text-ink">
                  Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                  <input
                    id="signin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full rounded-xl border border-white/10 bg-[#120E0A] py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="signin-password" className="block text-xs font-semibold text-ink">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-turmeric hover:text-amber-300"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                  <input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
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

              <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[#120E0A] text-chili focus:ring-chili"
                />
                <span>Remember me for 30 days</span>
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className="orange-glow-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending Sign-In Code...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <label className="mb-3 block text-center text-xs font-semibold text-ink">
                  6-Digit Sign-In Code
                </label>
                <OtpInput value={otp} onChange={setOtp} disabled={isLoading} />
                <p className="mt-3 text-center text-[11px] text-ink-soft">
                  Code expires in 5 minutes. Maximum 5 attempts allowed.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="orange-glow-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <span>Verify &amp; Sign In</span>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("credentials");
                    setOtp("");
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="text-ink-soft hover:text-ink"
                >
                  Back to Sign In
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={cooldown > 0 || isResending}
                  className="font-semibold text-turmeric hover:text-amber-300 disabled:cursor-not-allowed disabled:text-ink-muted"
                >
                  {isResending
                    ? "Sending..."
                    : cooldown > 0
                      ? `Resend code in ${cooldown}s`
                      : "Resend code"}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-ink-soft">
            New to Khao Hatke?{" "}
            <Link href="/signup" className="font-semibold text-chili hover:text-orange-400">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-ink-soft">
          Loading sign in...
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
