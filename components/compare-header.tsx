"use client";

import { useState } from "react";
import { PlusCircle } from "lucide-react";
import { MAX_COMPARE, type Restaurant } from "@/types";

interface CompareHeaderProps {
  restaurantsCount: number;
  addableOptions: Restaurant[];
  onAddRestaurant: (restaurantId: string) => void;
}

export function CompareHeader({
  restaurantsCount,
  addableOptions,
  onAddRestaurant,
}: CompareHeaderProps) {
  const [selectedToAdd, setSelectedToAdd] = useState("");

  function handleAdd() {
    if (!selectedToAdd) return;
    onAddRestaurant(selectedToAdd);
    setSelectedToAdd("");
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {restaurantsCount === 0 ? "Compare before you decide." : "Side-by-side comparison"}
        </h1>
        <p className="mt-2 text-ink-soft">
          {restaurantsCount === 0
            ? "Add up to 3 restaurants to compare prices, fees, provenance, ratings, and active deals side-by-side."
            : restaurantsCount === 1
            ? "1 place staged. Add at least one more restaurant to unlock comparative cost analysis."
            : `Comparing ${restaurantsCount} of a maximum ${MAX_COMPARE} places.`}
        </p>
      </div>

      {restaurantsCount < MAX_COMPARE && addableOptions.length > 0 && (
        <div className="flex items-center gap-2">
          <select
            aria-label="Select restaurant to add to comparison"
            value={selectedToAdd}
            onChange={(e) => setSelectedToAdd(e.target.value)}
            className="rounded-full border border-white/15 bg-[#16120E] px-4 py-2 text-xs text-ink focus:border-chili focus:outline-none"
          >
            <option value="">+ Add restaurant...</option>
            {addableOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.city})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedToAdd}
            onClick={handleAdd}
            className="orange-glow-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-glow-orange disabled:opacity-40"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      )}
    </div>
  );
}
