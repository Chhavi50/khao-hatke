"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

interface CompareStatusNoticesProps {
  missingIds: string[];
  onRemoveMissingIds: (ids: string[]) => void;
  error: string | null;
  onRetry: () => void;
}

export function CompareStatusNotices({
  missingIds,
  onRemoveMissingIds,
  error,
  onRetry,
}: CompareStatusNoticesProps) {
  return (
    <>
      {missingIds.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <span>
            Some saved comparison IDs could not be found or are unpublished: {missingIds.join(", ")}
          </span>
          <button
            type="button"
            onClick={() => onRemoveMissingIds(missingIds)}
            className="font-semibold text-amber-300 hover:underline"
          >
            Remove unavailable IDs
          </button>
        </div>
      )}

      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-chili/40 bg-chili/10 p-4 text-xs text-chili">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full border border-chili/40 bg-chili/20 px-3 py-1 font-semibold text-white hover:bg-chili/30"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}
    </>
  );
}
