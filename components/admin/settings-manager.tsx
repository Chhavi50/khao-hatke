"use client";

import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Database,
  Key,
  Shield,
  Layers,
  Terminal,
  ExternalLink,
  Copy,
  Check,
  Loader2,
} from "lucide-react";

interface Props {
  isConfigured: boolean;
  isAdminConfigured: boolean;
  hasUrl: boolean;
}

export function SettingsManager({ isConfigured, isAdminConfigured, hasUrl }: Props) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState<string | null>(null);

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Diagnostics Grid */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-3">
          Supabase Connection Diagnostics
        </h2>

        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-stone-900/60 p-3.5 border border-stone-800">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-stone-400" />
              <div>
                <p className="font-semibold text-xs text-white">NEXT_PUBLIC_SUPABASE_URL</p>
                <p className="text-[11px] text-stone-500">Your Supabase project URL endpoint</p>
              </div>
            </div>
            {hasUrl ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="h-4 w-4" /> Configured
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
                <XCircle className="h-4 w-4" /> Missing
              </span>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-stone-900/60 p-3.5 border border-stone-800">
            <div className="flex items-center gap-3">
              <Key className="h-5 w-5 text-stone-400" />
              <div>
                <p className="font-semibold text-xs text-white">NEXT_PUBLIC_SUPABASE_ANON_KEY</p>
                <p className="text-[11px] text-stone-500">Public browser client API key</p>
              </div>
            </div>
            {isConfigured ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="h-4 w-4" /> Configured
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
                <XCircle className="h-4 w-4" /> Missing
              </span>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-stone-900/60 p-3.5 border border-stone-800">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-stone-400" />
              <div>
                <p className="font-semibold text-xs text-white">SUPABASE_SERVICE_ROLE_KEY</p>
                <p className="text-[11px] text-stone-500">Server-only administrative secret key</p>
              </div>
            </div>
            {isAdminConfigured ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="h-4 w-4" /> Configured
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
                <XCircle className="h-4 w-4" /> Optional / Missing
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Step-by-Step Setup Guide */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-6">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-3">
          How to Connect Your Supabase PostgreSQL Project
        </h2>

        <div className="space-y-6 text-xs text-stone-300">
          {/* Step 1 */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-orange-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-500/20 text-xs">
                1
              </span>
              <span>Create a Supabase Project</span>
            </div>
            <p className="pl-7 text-stone-400 leading-relaxed">
              Sign up or log in at{" "}
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-orange-400 underline hover:text-orange-300"
              >
                supabase.com ↗
              </a>{" "}
              and create a new project named <code>khao-hatke</code>.
            </p>
          </div>

          {/* Step 2 */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-orange-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-500/20 text-xs">
                2
              </span>
              <span>Run Database Schema in SQL Editor</span>
            </div>
            <p className="pl-7 text-stone-400 leading-relaxed">
              Open the <strong>SQL Editor</strong> in your Supabase dashboard, paste the contents of{" "}
              <code>supabase/schema.sql</code> from this repository, and click <strong>Run</strong>. This will create
              the tables, indexes, RLS policies, and storage bucket.
            </p>
          </div>

          {/* Step 3 */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-orange-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-500/20 text-xs">
                3
              </span>
              <span>Add Keys to .env.local</span>
            </div>
            <p className="pl-7 text-stone-400 leading-relaxed">
              In Supabase Project Settings &rarr; <strong>API</strong>, copy your Project URL, anon key, and service_role key into{" "}
              <code>.env.local</code>:
            </p>

            <div className="relative pl-7">
              <pre className="rounded-xl bg-stone-900 p-4 font-mono text-[11px] text-stone-300 border border-stone-800 overflow-x-auto">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...`}
              </pre>
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(
                    `NEXT_PUBLIC_SUPABASE_URL=\nNEXT_PUBLIC_SUPABASE_ANON_KEY=\nSUPABASE_SERVICE_ROLE_KEY=`,
                    "env"
                  )
                }
                className="absolute right-3 top-3 rounded bg-stone-800 p-1.5 text-stone-400 hover:text-white"
              >
                {copiedKey === "env" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Step 4 */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-orange-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-500/20 text-xs">
                4
              </span>
              <span>Create Your First Administrator Account</span>
            </div>
            <p className="pl-7 text-stone-400 leading-relaxed">
              In Supabase Dashboard &rarr; <strong>Authentication &rarr; Users</strong>, click &quot;Add User&quot; with your email and password.
              Then in the SQL Editor, grant administrator role by running:
            </p>

            <div className="relative pl-7">
              <pre className="rounded-xl bg-stone-900 p-4 font-mono text-[11px] text-stone-300 border border-stone-800 overflow-x-auto">
{`-- Replace with your admin email
UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'your-email@example.com';`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
