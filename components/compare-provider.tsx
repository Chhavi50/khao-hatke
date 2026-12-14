"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MAX_COMPARE } from "@/types";

const STORAGE_KEY = "khao_hatke_compare_ids";
const DISH_STORAGE_KEY = "khao_hatke_compare_dishes";

interface CompareContextValue {
  selectedIds: string[];
  selectedDishes: Record<string, string>;
  isSelected: (id: string) => boolean;
  addToCompare: (id: string) => void;
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  setSelectedDish: (restaurantId: string, dishKey: string | null) => void;
  setSelectedDishesMap: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
  limitMessage: string | null;
}

const CompareContext = createContext<CompareContextValue | null>(null);

function parseStoredIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .slice(0, MAX_COMPARE);
    }
  } catch {
    // Malformed JSON handled gracefully
  }
  return [];
}

function parseStoredDishes(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof k === "string" && typeof v === "string" && k.trim() && v.trim()) {
          clean[k] = v;
        }
      }
      return clean;
    }
  } catch {
    // Malformed JSON handled gracefully
  }
  return {};
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedDishes, setSelectedDishes] = useState<Record<string, string>>({});
  const [isHydrated, setIsHydrated] = useState(false);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  // Restore stored IDs and dish selections safely on client mount without causing SSR mismatch
  useEffect(() => {
    try {
      const storedIds = parseStoredIds(window.localStorage.getItem(STORAGE_KEY));
      if (storedIds.length > 0) {
        setSelectedIds(storedIds);
      }
      const storedDishes = parseStoredDishes(window.localStorage.getItem(DISH_STORAGE_KEY));
      if (Object.keys(storedDishes).length > 0) {
        setSelectedDishes(storedDishes);
      }
    } catch (e) {
      console.warn("[CompareProvider] Failed to read from localStorage:", e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Sync restaurant IDs to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (selectedIds.length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedIds));
      }
    } catch (e) {
      console.warn("[CompareProvider] Failed to save IDs to localStorage:", e);
    }
  }, [selectedIds, isHydrated]);

  // Sync selected dish identifiers to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (Object.keys(selectedDishes).length === 0) {
        window.localStorage.removeItem(DISH_STORAGE_KEY);
      } else {
        window.localStorage.setItem(DISH_STORAGE_KEY, JSON.stringify(selectedDishes));
      }
    } catch (e) {
      console.warn("[CompareProvider] Failed to save dishes to localStorage:", e);
    }
  }, [selectedDishes, isHydrated]);

  const isSelected = useCallback((id: string) => selectedIds.includes(id), [selectedIds]);

  const addToCompare = useCallback((id: string) => {
    setSelectedIds((current) => {
      if (current.includes(id)) return current;
      if (current.length >= MAX_COMPARE) {
        setLimitMessage(`Compare up to ${MAX_COMPARE} places at a time.`);
        window.setTimeout(() => setLimitMessage(null), 2600);
        return current;
      }
      return [...current, id];
    });
  }, []);

  const removeFromCompare = useCallback((id: string) => {
    setSelectedIds((current) => current.filter((x) => x !== id));
    setSelectedDishes((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setSelectedIds([]);
    setSelectedDishes({});
  }, []);

  const setSelectedDish = useCallback((restaurantId: string, dishKey: string | null) => {
    setSelectedDishes((prev) => {
      const next = { ...prev };
      if (!dishKey) {
        delete next[restaurantId];
      } else {
        next[restaurantId] = dishKey;
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      selectedIds,
      selectedDishes,
      isSelected,
      addToCompare,
      removeFromCompare,
      clearCompare,
      setSelectedDish,
      setSelectedDishesMap: setSelectedDishes,
      limitMessage,
    }),
    [selectedIds, selectedDishes, isSelected, addToCompare, removeFromCompare, clearCompare, setSelectedDish, limitMessage]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within a CompareProvider");
  return ctx;
}
