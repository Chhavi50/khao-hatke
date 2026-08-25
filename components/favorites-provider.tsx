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

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshFavorites = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/favorites", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      const data = (await response.json()) as FavoritesListResponse;
      setFavoriteIds(data.restaurantIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load favorites");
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

      setFavoriteIds((current) =>
        alreadySaved ? current.filter((id) => id !== restaurantId) : [...current, restaurantId]
      );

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
        setFavoriteIds(previous);
        setError(err instanceof Error ? err.message : "Failed to update favorite");
        return false;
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
