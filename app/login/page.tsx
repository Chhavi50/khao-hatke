import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthPanel } from "@/components/auth-panel";
import { getAuthenticatedUserFromCookies } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign In | Khao Hatke",
  description: "Sign in to your Khao Hatke account to manage favorites and reviews.",
};

function getSafeRedirect(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/profile";
  return raw;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams?: { mode?: string; redirect?: string };
}) {
  const safeRedirect = getSafeRedirect(searchParams?.redirect);
  const existingUser = getAuthenticatedUserFromCookies();
  if (existingUser) {
    redirect(safeRedirect);
  }

  const initialMode = searchParams?.mode === "signup" ? "signup" : "login";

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
          Khao Hatke Account
        </h1>
        <p className="mt-1.5 text-xs text-ink-soft">
          Sign in or register in seconds to keep your favorite spots synced.
        </p>
      </div>

      <AuthPanel initialMode={initialMode} redirectTo={safeRedirect} />
    </div>
  );
}
