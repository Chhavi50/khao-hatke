"use client";

import { useState } from "react";
import { MapPin, ChevronDown } from "lucide-react";

const CITIES = ["Chandigarh", "Mohali", "Panchkula", "Delhi"];

interface LocationSelectorProps {
  value?: string;
  onChange?: (city: string) => void;
}

export function LocationSelector({ value, onChange }: LocationSelectorProps = {}) {
  const [internalCity, setInternalCity] = useState(CITIES[0]);
  const [open, setOpen] = useState(false);

  const city = value ?? internalCity;

  function handleSelect(nextCity: string) {
    if (onChange) {
      onChange(nextCity);
    } else {
      setInternalCity(nextCity);
    }
    setOpen(false);
  }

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
                onClick={() => handleSelect(c)}
                className={`w-full px-4 py-2.5 text-left text-sm hover:bg-paper-dim ${
                  c === city ? "font-semibold text-chili bg-paper-dim/60" : "text-ink"
                }`}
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
