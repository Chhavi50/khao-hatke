"use client";

import { useState } from "react";
import { MapPin, ChevronDown } from "lucide-react";

const CITIES = ["All Cities", "Chandigarh", "Mohali", "Panchkula", "Delhi"];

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
        className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-200 transition-colors hover:bg-white/[0.08] hover:text-white sm:w-auto"
      >
        <MapPin className="h-4 w-4 text-orange-500 shrink-0" />
        <span className="font-semibold">{city}</span>
        <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
      </button>
      {open && (
        <ul className="absolute left-0 top-full z-30 mt-2 w-48 overflow-hidden rounded-2xl border border-white/10 bg-[#16120E]/95 p-1 shadow-2xl backdrop-blur-xl">
          {CITIES.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => handleSelect(c)}
                className={`w-full rounded-xl px-3.5 py-2 text-left text-sm transition-colors ${
                  c === city
                    ? "font-semibold text-orange-400 bg-orange-500/15"
                    : "text-stone-300 hover:bg-white/[0.06] hover:text-white"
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
