import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthPanel } from "@/components/auth-panel";
import { getAuthenticatedUserFromCookies } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create Account | Khao Hatke",
  description: "Sign up for a Khao Hatke account to save your favorite restaurants and post reviews.",
};

function getSafeRedirect(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/profile";
  return raw;
}

export default function SignupPage({
  searchParams,
}: {
  searchParams?: { redirect?: string };
}) {
  const safeRedirect = getSafeRedirect(searchParams?.redirect);
  const existingUser = getAuthenticatedUserFromCookies();
  if (existingUser) {
    redirect(safeRedirect);
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-6 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Khao Hatke</span>
        </Link>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">
          Join Khao Hatke
        </h1>
        <p className="mt-1.5 text-xs text-ink-soft">
          Create your customer account to sync favorites and review restaurants.
        </p>
      </div>

      <AuthPanel initialMode="signup" redirectTo={safeRedirect} />
    </div>
  );
}
