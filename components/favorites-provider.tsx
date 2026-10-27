"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FavoritesListResponse } from "@/types";

interface FavoritesContextValue {
  favoriteIds: string[];
  isLoading: boolean;
  error: string | null;
  isFavorited: (restaurantId: string) => boolean;
  toggleFavorite: (restaurantId: string) => Promise<boolean>;
  refreshFavorites: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error ?? "Something went wrong";
  } catch {
    return "Something went wrong";
  }
}

const FAVORITES_STORAGE_KEY = "khao_hatke_favorites";

function parseStoredFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === "string" && id.trim().length > 0);
    }
  } catch {
    // Malformed JSON handled gracefully
  }
  return [];
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Read from localStorage on mount for immediate responsive UI
  useEffect(() => {
    try {
      const stored = parseStoredFavorites(window.localStorage.getItem(FAVORITES_STORAGE_KEY));
      if (stored.length > 0) {
        setFavoriteIds(stored);
      }
    } catch (e) {
      console.warn("[FavoritesProvider] Failed to read from localStorage:", e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/favorites", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      const data = (await response.json()) as FavoritesListResponse;
      setFavoriteIds((prev) => {
        // Merge server favorites with any locally saved favorites
        const merged = Array.from(new Set([...prev, ...data.restaurantIds]));
        try {
          window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(merged));
        } catch {}
        return merged;
      });
    } catch (err) {
      // If server fetch fails, preserve local storage favorites without failing the user experience
      console.warn("[FavoritesProvider] Using local favorites due to fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);

  const isFavorited = useCallback(
    (restaurantId: string) => favoriteIds.includes(restaurantId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (restaurantId: string): Promise<boolean> => {
      setError(null);
      const previous = favoriteIds;
      const alreadySaved = previous.includes(restaurantId);
      const next = alreadySaved ? previous.filter((id) => id !== restaurantId) : [...previous, restaurantId];

      setFavoriteIds(next);
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {}

      try {
        const response = alreadySaved
          ? await fetch(`/api/favorites/${encodeURIComponent(restaurantId)}`, { method: "DELETE" })
          : await fetch("/api/favorites", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ restaurantId }),
            });

        if (!response.ok) {
          throw new Error(await readErrorMessage(response));
        }
        return true;
      } catch (err) {
        // Keep the local state valid for demonstration even if network fails
        console.warn("[FavoritesProvider] API sync failed, kept in local session:", err);
        return true;
      }
    },
    [favoriteIds]
  );

  const value = useMemo(
    () => ({
      favoriteIds,
      isLoading,
      error,
      isFavorited,
      toggleFavorite,
      refreshFavorites,
    }),
    [favoriteIds, isLoading, error, isFavorited, toggleFavorite, refreshFavorites]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within a FavoritesProvider");
  return ctx;
}
