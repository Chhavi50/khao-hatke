"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  UserRound,
} from "lucide-react";
import { OtpInput } from "@/components/otp-input";
import { useAuth } from "@/components/auth-provider";

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "One number", test: (p: string) => /[0-9]/.test(p) },
  { label: "One special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function SignUpPage() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [step, setStep] = useState<"form" | "otp">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, confirmPassword }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Unable to create account.");
      }

      setEmail(data.email || email.trim().toLowerCase());
      setCooldown(data.cooldownSeconds ?? 60);
      setStep("otp");
      setSuccessMessage("We sent a 6-digit verification code to your email.");
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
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
      const res = await fetch("/api/auth/verify-otp", {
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
      setSuccessMessage("Account verified! Redirecting...");
      router.push("/profile");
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
        body: JSON.stringify({ email, purpose: "signup" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not resend code.");
      }
      setOtp("");
      setCooldown(data.cooldownSeconds ?? 60);
      setSuccessMessage("A fresh 6-digit code has been sent to your email.");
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
            {step === "form" ? (
              <UserRound className="h-6 w-6 text-white" />
            ) : (
              <ShieldCheck className="h-6 w-6 text-white" />
            )}
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {step === "form" ? "Create your account" : "Verify your email"}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-ink-soft">
            {step === "form"
              ? "Save favorite spots, compare deals, and sync your food passport."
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

          {step === "form" ? (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-ink">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <UserRound className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                  <input
                    id="signup-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-xl border border-white/10 bg-[#120E0A] py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-ink">
                  Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                  <input
                    id="signup-email"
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
                <label htmlFor="signup-password" className="block text-xs font-semibold text-ink">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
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

                {password.length > 0 && (
                  <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {PASSWORD_RULES.map((rule) => {
                      const passed = rule.test(password);
                      return (
                        <li
                          key={rule.label}
                          className={`flex items-center gap-1.5 text-[11px] ${
                            passed ? "text-curry-400" : "text-ink-soft/70"
                          }`}
                        >
                          <Check className={`h-3 w-3 ${passed ? "opacity-100" : "opacity-30"}`} />
                          <span>{rule.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <label htmlFor="signup-confirm" className="block text-xs font-semibold text-ink">
                  Confirm Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-soft/60" />
                  <input
                    id="signup-confirm"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border border-white/10 bg-[#120E0A] py-2.5 pl-10 pr-10 text-sm text-ink placeholder:text-ink-soft/40 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    className="absolute right-3 top-2.5 text-ink-soft/70 hover:text-ink"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                    <span>Sending Verification Code...</span>
                  </>
                ) : (
                  <span>Send Verification Code</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <label className="mb-3 block text-center text-xs font-semibold text-ink">
                  6-Digit Verification Code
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
                  <span>Verify &amp; Activate Account</span>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("form");
                    setOtp("");
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="text-ink-soft hover:text-ink"
                >
                  Change email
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
            Already have an account?{" "}
            <Link href="/signin" className="font-semibold text-chili hover:text-orange-400">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
