import type { ListingSource, PricingSource } from "@/types";

interface DataSourceBadgeProps {
  source?: ListingSource;
  pricingSource?: PricingSource;
  compact?: boolean;
}

export function DataSourceBadge({
  source = "curated_demo",
  compact = false,
}: DataSourceBadgeProps) {
  if (source === "google_places") {
    return (
      <span
        title="Business listing data supplied by Google Places (New). Powered by Google."
        className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-800"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
        <span>Google Places</span>
        {!compact && <span className="text-[10px] text-sky-600/80">• Powered by Google</span>}
      </span>
    );
  }

  if (source === "osm") {
    return (
      <span
        title="Business listing data supplied by OpenStreetMap."
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>OpenStreetMap</span>
      </span>
    );
  }

  if (source === "verified_manual") {
    return (
      <span
        title="Directly verified by Khao Hatke team or restaurant manager."
        className="inline-flex items-center gap-1.5 rounded-full border border-curry-200 bg-curry-50 px-2.5 py-0.5 text-[11px] font-medium text-curry-800"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-curry-600" />
        <span>Verified Listing</span>
      </span>
    );
  }

  // Default: curated_demo
  return (
    <span
      title="Demonstration preview. Connect live provider for live directory information."
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-dim px-2 py-0.5 text-[10px] font-medium text-ink-soft"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-ink-soft/40" />
      <span>Demo Listing</span>
    </span>
  );
}

export function PricingNoticeBadge() {
  return (
    <span
      title="Pricing is a demonstration simulation. Real-time aggregator prices are not connected."
      className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/80 px-2 py-0.5 text-[10px] font-medium text-amber-900"
    >
      <span>Demo Pricing Preview</span>
    </span>
  );
}
