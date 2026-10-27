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
        className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300 backdrop-blur-md"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
        <span>Google Places</span>
        {!compact && <span className="text-[9px] text-sky-400/80">• Live</span>}
      </span>
    );
  }

  if (source === "osm") {
    return (
      <span
        title="Business listing data supplied by OpenStreetMap."
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 backdrop-blur-md"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span>OpenStreetMap</span>
      </span>
    );
  }

  if (source === "verified_manual") {
    return (
      <span
        title="Directly verified by Khao Hatke team or restaurant manager."
        className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-orange-300 backdrop-blur-md"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
        <span>Verified Listing</span>
      </span>
    );
  }

  // Default: curated_demo
  return (
    <span
      title="Demonstration preview. Connect live provider for live directory information."
      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-stone-300 backdrop-blur-md"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-orange-500/80" />
      <span>Curated Demo</span>
    </span>
  );
}

export function PricingNoticeBadge() {
  return (
    <span
      title="Pricing is a demonstration simulation. Real-time aggregator prices are not connected."
      className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-md"
    >
      <span>Demo Pricing Preview</span>
    </span>
  );
}
