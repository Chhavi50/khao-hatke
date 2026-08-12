"use client";

import { useState } from "react";
import { MapPin, ChevronDown } from "lucide-react";

const CITIES = ["Chandigarh", "Mohali", "Panchkula", "Delhi"];

export function LocationSelector() {
  const [city, setCity] = useState(CITIES[0]);
  const [open, setOpen] = useState(false);

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 rounded-[10px] px-3 py-2.5 text-sm font-medium text-ink hover:bg-paper-dim sm:w-auto"
      >
        <MapPin className="h-4 w-4 text-chili" />
        {city}
        <ChevronDown className="h-3.5 w-3.5 text-ink-soft" />
      </button>
      {open && (
        <ul className="absolute left-0 top-full z-20 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-white shadow-card">
          {CITIES.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => {
                  setCity(c);
                  setOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-paper-dim"
              >
                {c}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
