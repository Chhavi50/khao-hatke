"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { LocationSelector } from "@/components/location-selector";

interface SearchBarProps {
  /** Pass to make the input controlled (e.g. from the /restaurants page). */
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onValueChange, placeholder }: SearchBarProps) {
  const [internalQuery, setInternalQuery] = useState("");
  const isControlled = value !== undefined;
  const query = isControlled ? value : internalQuery;

  function setQuery(next: string) {
    if (onValueChange) onValueChange(next);
    if (!isControlled) setInternalQuery(next);
  }

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="ticket-stub flex w-full flex-col gap-2 border border-line bg-white p-2 shadow-card sm:flex-row sm:items-center"
    >
      <div className="flex flex-1 items-center gap-2 px-3 py-2.5">
        <Search className="h-5 w-5 shrink-0 text-ink-soft" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="text"
          placeholder={placeholder ?? "Search restaurants, dishes, cuisines..."}
          className="w-full bg-transparent text-sm text-ink placeholder:text-ink-soft focus:outline-none sm:text-base"
        />
      </div>
      <div className="hidden h-8 w-px bg-line sm:block" />
      <LocationSelector />
      <button
        type="submit"
        className="w-full shrink-0 rounded-[10px] bg-chili px-6 py-3 text-sm font-bold text-paper transition-colors hover:bg-chili-600 sm:w-auto"
      >
        Search
      </button>
    </form>
  );
}
