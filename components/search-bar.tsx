"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { LocationSelector } from "@/components/location-selector";
import { getRestaurants } from "@/lib/data";
import {
  getSearchSuggestions,
  MAX_SEARCH_LENGTH,
  validateSearchQuery,
} from "@/services/restaurant-search";

interface SearchBarProps {
  /** Pass to make the input controlled (e.g. from the /restaurants page). */
  value?: string;
  onValueChange?: (value: string) => void;
  city?: string;
  onCityChange?: (city: string) => void;
  placeholder?: string;
  showSuggestions?: boolean;
}

export function SearchBar({
  value,
  onValueChange,
  city: controlledCity,
  onCityChange,
  placeholder,
  showSuggestions = true,
}: SearchBarProps) {
  const [internalQuery, setInternalQuery] = useState("");
  const [internalCity, setInternalCity] = useState("Chandigarh");
  const [error, setError] = useState<string | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const isControlled = value !== undefined;
  const query = isControlled ? value : internalQuery;
  const currentCity = controlledCity ?? internalCity;

  function handleCityChange(nextCity: string) {
    if (onCityChange) onCityChange(nextCity);
    if (!controlledCity) setInternalCity(nextCity);
  }

  function setQuery(next: string) {
    if (onValueChange) onValueChange(next);
    if (!isControlled) setInternalQuery(next);
    setError(validateSearchQuery(next));
  }

  const suggestions = useMemo(() => {
    if (!showSuggestions) return [];
    return getSearchSuggestions(getRestaurants(), query);
  }, [query, showSuggestions]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setSuggestionsOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextError = validateSearchQuery(query);
    setError(nextError);
    if (nextError) return;

    const trimmed = query.trim();
    if (trimmed !== query) setQuery(trimmed);

    setSuggestionsOpen(false);

    if (!isControlled) {
      const params = new URLSearchParams();
      if (trimmed) params.set("q", trimmed);
      if (currentCity) params.set("city", currentCity);
      window.location.assign(`/restaurants?${params.toString()}`);
    }
  }

  const listId = "restaurant-search-suggestions";

  return (
    <div ref={wrapRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        className="ticket-stub flex w-full flex-col gap-2 border border-line bg-white p-2 shadow-card sm:flex-row sm:items-center"
        noValidate
      >
        <div className="relative flex flex-1 items-center gap-2 px-3 py-2.5">
          <Search className="h-5 w-5 shrink-0 text-ink-soft" />

          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSuggestionsOpen(true);
            }}
            onFocus={() => setSuggestionsOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSuggestionsOpen(false);
            }}
            type="text"
            maxLength={MAX_SEARCH_LENGTH}
            autoComplete="off"
            role="combobox"
            aria-expanded={suggestionsOpen && suggestions.length > 0}
            aria-controls={listId}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "search-error" : undefined}
            placeholder={placeholder ?? "Search restaurants, dishes, cuisines..."}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-soft focus:outline-none sm:text-base"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestionsOpen(false);
              }}
              className="text-sm font-bold text-ink-soft hover:text-ink"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <div className="hidden h-8 w-px bg-line sm:block" />
        <LocationSelector value={currentCity} onChange={handleCityChange} />
        <button
          type="submit"
          className="w-full shrink-0 rounded-[10px] bg-chili px-6 py-3 text-sm font-bold text-paper transition-colors hover:bg-chili-600 sm:w-auto"
        >
          Search
        </button>
      </form>

      {error && (
        <p id="search-error" role="alert" className="mt-2 text-sm font-medium text-chili">
          {error}
        </p>
      )}

      {suggestionsOpen && suggestions.length > 0 && !error && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-line bg-white shadow-card"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion} role="option" aria-selected={suggestion === query}>
              <button
                type="button"
                onClick={() => {
                  setQuery(suggestion);
                  setSuggestionsOpen(false);
                  if (!isControlled) {
                    window.location.assign(`/restaurants?q=${encodeURIComponent(suggestion)}`);
                  }
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink hover:bg-paper-dim"
              >
                <Search className="h-3.5 w-3.5 text-ink-soft" />
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
