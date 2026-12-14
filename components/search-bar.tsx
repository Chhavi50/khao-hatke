"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { LocationSelector } from "@/components/location-selector";
import {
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
  const [suggestions, setSuggestions] = useState<string[]>([]);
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

  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || !trimmed || validateSearchQuery(trimmed)) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ suggest: "1", q: trimmed });
        if (currentCity && currentCity !== "All Cities") {
          params.set("city", currentCity);
        }
        const res = await fetch(`/api/restaurants?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, currentCity, showSuggestions]);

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
        className="flex w-full flex-col gap-2 rounded-2xl sm:rounded-full border border-white/10 bg-[#15120F]/85 p-2 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center transition-all focus-within:border-orange-500/40 focus-within:shadow-[0_0_25px_rgba(249,115,22,0.2)]"
        noValidate
      >
        <div className="relative flex flex-1 items-center gap-3 px-3.5 py-1.5">
          <Search className="h-5 w-5 shrink-0 text-orange-500" />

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
            className="w-full bg-transparent text-sm text-white placeholder:text-stone-400 focus:outline-none sm:text-base font-medium"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestionsOpen(false);
              }}
              className="text-xs font-bold text-stone-400 hover:text-white"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <div className="hidden h-7 w-px bg-white/10 sm:block" />
        <LocationSelector value={currentCity} onChange={handleCityChange} />
        <button
          type="submit"
          className="orange-glow-btn flex items-center justify-center gap-2 rounded-xl sm:rounded-full px-6 py-3 text-sm font-bold text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Search className="h-4 w-4 stroke-[2.5]" />
          <span>Search</span>
        </button>
      </form>

      {error && (
        <p id="search-error" role="alert" className="mt-2 px-2 text-sm font-medium text-orange-400">
          {error}
        </p>
      )}

      {suggestionsOpen && suggestions.length > 0 && !error && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#16120E]/95 p-1 shadow-2xl backdrop-blur-xl"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion} role="option" aria-selected={suggestion === query}>
              <button
                type="button"
                onClick={() => {
                  setQuery(suggestion);
                  setSuggestionsOpen(false);
                  if (!isControlled) {
                    const params = new URLSearchParams();
                    params.set("q", suggestion);
                    if (currentCity) params.set("city", currentCity);
                    window.location.assign(`/restaurants?${params.toString()}`);
                  }
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm text-stone-200 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <Search className="h-3.5 w-3.5 text-orange-400" />
                <span>{suggestion}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
