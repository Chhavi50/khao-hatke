"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { MAX_COMPARE } from "@/types";

interface CompareContextValue {
  selectedIds: string[];
  isSelected: (id: string) => boolean;
  addToCompare: (id: string) => void;
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  limitMessage: string | null;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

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
