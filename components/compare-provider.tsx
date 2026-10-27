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

interface CompareContextValue {
  selectedIds: string[];
  isSelected: (id: string) => boolean;
  addToCompare: (id: string) => void;
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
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

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  // Restore stored IDs safely on client mount without causing SSR mismatch
  useEffect(() => {
    try {
      const stored = parseStoredIds(window.localStorage.getItem(STORAGE_KEY));
      if (stored.length > 0) {
        setSelectedIds(stored);
      }
    } catch (e) {
      console.warn("[CompareProvider] Failed to read from localStorage:", e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Sync to localStorage whenever selectedIds changes (only after hydration)
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (selectedIds.length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedIds));
      }
    } catch (e) {
      console.warn("[CompareProvider] Failed to save to localStorage:", e);
    }
  }, [selectedIds, isHydrated]);

  const isSelected = useCallback((id: string) => selectedIds.includes(id), [selectedIds]);

  const addToCompare = useCallback(
    (id: string) => {
      setSelectedIds((current) => {
        if (current.includes(id)) return current;
        if (current.length >= MAX_COMPARE) {
          setLimitMessage(`Compare up to ${MAX_COMPARE} places at a time.`);
          window.setTimeout(() => setLimitMessage(null), 2600);
          return current;
        }
        return [...current, id];
      });
    },
    []
  );

  const removeFromCompare = useCallback((id: string) => {
    setSelectedIds((current) => current.filter((x) => x !== id));
  }, []);

  const clearCompare = useCallback(() => setSelectedIds([]), []);

  const value = useMemo(
    () => ({ selectedIds, isSelected, addToCompare, removeFromCompare, clearCompare, limitMessage }),
    [selectedIds, isSelected, addToCompare, removeFromCompare, clearCompare, limitMessage]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within a CompareProvider");
  return ctx;
}
