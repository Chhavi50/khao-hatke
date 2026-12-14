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
import type { AuthUser } from "@/components/auth-panel";
import { csrfHeaders } from "@/lib/csrf-client";

interface FavoritesContextValue {
  favoriteIds: string[];
  authUser: AuthUser | null;
  isAuthenticated: boolean;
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
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshFavorites = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const authRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (!authRes.ok) {
        setAuthUser(null);
        setIsAuthenticated(false);
        setFavoriteIds([]);
        return;
      }

      const authData = (await authRes.json()) as { authenticated?: boolean; user?: AuthUser | null };
      if (!authData.authenticated) {
        setAuthUser(null);
        setIsAuthenticated(false);
        setFavoriteIds([]);
        return;
      }

      setAuthUser(authData.user ?? null);
      setIsAuthenticated(true);
      const response = await fetch("/api/favorites", { cache: "no-store" });
      if (response.status === 401) {
        setAuthUser(null);
        setIsAuthenticated(false);
        setFavoriteIds([]);
        return;
      }
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      const data = (await response.json()) as FavoritesListResponse;
      setFavoriteIds(Array.isArray(data.restaurantIds) ? data.restaurantIds : []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshFavorites();
    const handleAuthChange = () => {
      void refreshFavorites();
    };
    window.addEventListener("khao-auth-change", handleAuthChange);
    return () => window.removeEventListener("khao-auth-change", handleAuthChange);
  }, [refreshFavorites]);

  const isFavorited = useCallback(
    (restaurantId: string) => favoriteIds.includes(restaurantId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (restaurantId: string): Promise<boolean> => {
      setError(null);

      if (!isAuthenticated) {
        const currentDest =
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/";
        window.location.assign(`/login?redirect=${encodeURIComponent(currentDest)}`);
        return false;
      }

      const previous = favoriteIds;
      const alreadySaved = previous.includes(restaurantId);
      const next = alreadySaved
        ? previous.filter((id) => id !== restaurantId)
        : [...previous, restaurantId];

      setFavoriteIds(next);

      try {
        const response = alreadySaved
          ? await fetch(`/api/favorites/${encodeURIComponent(restaurantId)}`, {
              method: "DELETE",
              headers: csrfHeaders(),
            })
          : await fetch("/api/favorites", {
              method: "POST",
              headers: csrfHeaders({ "Content-Type": "application/json" }),
              body: JSON.stringify({ restaurantId }),
            });

        if (response.status === 401) {
          setIsAuthenticated(false);
          setFavoriteIds([]);
          const currentDest = `${window.location.pathname}${window.location.search}`;
          window.location.assign(`/login?redirect=${encodeURIComponent(currentDest)}`);
          return false;
        }

        if (!response.ok) {
          throw new Error(await readErrorMessage(response));
        }

        return !alreadySaved;
      } catch (err) {
        setFavoriteIds(previous);
        setError((err as Error).message);
        return alreadySaved;
      }
    },
    [favoriteIds, isAuthenticated]
  );

  const value = useMemo(
    () => ({
      favoriteIds,
      authUser,
      isAuthenticated,
      isLoading,
      error,
      isFavorited,
      toggleFavorite,
      refreshFavorites,
    }),
    [favoriteIds, authUser, isAuthenticated, isLoading, error, isFavorited, toggleFavorite, refreshFavorites]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used inside FavoritesProvider");
  return ctx;
}
