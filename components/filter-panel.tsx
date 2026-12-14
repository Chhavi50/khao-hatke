"use client";

import type { Cuisine, Feature, OrderType, PerfectFor, RestaurantCategory, RestaurantFilters } from "@/types";
import { emptyFilters } from "@/types";
import { PRICE_BUCKETS, RATING_OPTIONS, DISTANCE_OPTIONS, SERVICE_MODE_OPTIONS } from "@/services/restaurant-search";
import { cn } from "@/lib/utils";

const CATEGORIES: RestaurantCategory[] = ["Cafe", "Restaurant", "Fast Food", "Bakery", "Dessert"];
const CUISINES: Cuisine[] = [
  "Indian",
  "Chinese",
  "Italian",
  "Cafe",
  "Pizza",
  "Burgers",
  "Continental",
  "Breakfast",
  "Desserts",
  "Healthy",
];
const PERFECT_FOR_TAGS: PerfectFor[] = ["Study", "Work", "Date", "Friends", "Celebrations", "Late Night"];
const FEATURES: Feature[] = ["Wifi", "Study Friendly", "Outdoor Seating", "Delivery", "Dine-in", "Cozy"];

interface FilterPanelProps {
  filters: RestaurantFilters;
  onChange: (filters: RestaurantFilters) => void;
  hasUserLocation?: boolean;
  availableAreas?: string[];
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/10 py-5 first:pt-0 last:border-none">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-soft">{title}</h3>
      {children}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200",
        active
          ? "border-chili bg-chili/25 text-white shadow-glow-orange font-semibold"
          : "border-white/10 bg-white/5 text-ink-soft hover:border-white/20 hover:text-ink hover:bg-white/10"
      )}
    >
      {children}
    </button>
  );
}

export function FilterPanel({
  filters,
  onChange,
  hasUserLocation = false,
  availableAreas = [],
}: FilterPanelProps) {
  function toggleArrayValue<T>(key: keyof RestaurantFilters, value: T) {
    const current = (filters[key] as unknown as T[]) ?? [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ ...filters, [key]: next });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Filters</h2>
        <button
          type="button"
          onClick={() => onChange(emptyFilters)}
          className="text-xs font-semibold text-chili hover:underline"
        >
          Reset all
        </button>
      </div>

      <Section title="Category">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Chip key={c} active={filters.categories.includes(c)} onClick={() => toggleArrayValue("categories", c)}>
              {c}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Cuisine">
        <div className="flex flex-wrap gap-2">
          {CUISINES.map((c) => (
            <Chip key={c} active={filters.cuisines.includes(c)} onClick={() => toggleArrayValue("cuisines", c)}>
              {c}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Perfect For">
        <div className="flex flex-wrap gap-2">
          {PERFECT_FOR_TAGS.map((t) => (
            <Chip
              key={t}
              active={Boolean(filters.tags?.includes(t))}
              onClick={() => toggleArrayValue("tags", t)}
            >
              {t}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Price for two">
        <div className="flex flex-wrap gap-2">
          {PRICE_BUCKETS.map((b) => (
            <Chip
              key={b.key}
              active={filters.priceBuckets.includes(b.key)}
              onClick={() => toggleArrayValue("priceBuckets", b.key)}
            >
              {b.label}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Rating">
        <div className="flex flex-wrap gap-2">
          {RATING_OPTIONS.map((r) => (
            <Chip
              key={r}
              active={filters.minRating === r}
              onClick={() => onChange({ ...filters, minRating: filters.minRating === r ? null : r })}
            >
              {r.toFixed(1)}+
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Dining Channel">
        <div className="flex flex-wrap gap-2">
          {SERVICE_MODE_OPTIONS.map((m) => (
            <Chip
              key={m.key}
              active={Boolean(filters.serviceModes?.includes(m.key))}
              onClick={() => toggleArrayValue<OrderType>("serviceModes", m.key)}
            >
              {m.label}
            </Chip>
          ))}
        </div>
      </Section>

      {availableAreas.length > 0 && (
        <Section title="Area / Locality">
          <div className="flex flex-wrap gap-2">
            {availableAreas.slice(0, 10).map((areaName) => (
              <Chip
                key={areaName}
                active={filters.area === areaName}
                onClick={() =>
                  onChange({
                    ...filters,
                    area: filters.area === areaName ? "" : areaName,
                  })
                }
              >
                {areaName}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      <Section title="Distance">
        {hasUserLocation ? (
          <div className="flex flex-wrap gap-2">
            {DISTANCE_OPTIONS.map((d) => (
              <Chip
                key={d.key}
                active={filters.maxDistanceKm === d.key}
                onClick={() =>
                  onChange({ ...filters, maxDistanceKm: filters.maxDistanceKm === d.key ? null : d.key })
                }
              >
                {d.label}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-soft/80">
            Enable &ldquo;Use My Location&rdquo; above to filter by live GPS distance.
          </p>
        )}
      </Section>

      <Section title="Features">
        <div className="flex flex-col gap-2.5">
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={filters.openNow}
              onChange={(e) => onChange({ ...filters, openNow: e.target.checked })}
              className="h-4 w-4 rounded border-line accent-chili"
            />
            Open Now
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={filters.offersOnly}
              onChange={(e) => onChange({ ...filters, offersOnly: e.target.checked })}
              className="h-4 w-4 rounded border-line accent-chili"
            />
            Deals Available
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={filters.vegOnly}
              onChange={(e) => onChange({ ...filters, vegOnly: e.target.checked })}
              className="h-4 w-4 rounded border-line accent-chili"
            />
            Vegetarian
          </label>
          {FEATURES.map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={filters.features.includes(f)}
                onChange={() => toggleArrayValue("features", f)}
                className="h-4 w-4 rounded border-line accent-chili"
              />
              {f}
            </label>
          ))}
        </div>
      </Section>
    </div>
  );
}
