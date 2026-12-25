"use client";

import { useCallback, useSyncExternalStore } from "react";

const subscribeNever = () => () => {};

/** False during server rendering and hydration, true afterwards. */
export function useMounted() {
  return useSyncExternalStore(subscribeNever, () => true, () => false);
}

const listeners = new Set<() => void>();
const memory = new Map<string, string>();

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

/** A preference kept in this browser. Falls back to memory when storage is blocked. */
export function usePreference<T extends string>(key: string, options: readonly T[], fallback: T) {
  const value = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      window.addEventListener("storage", notify);
      return () => {
        listeners.delete(notify);
        window.removeEventListener("storage", notify);
      };
    },
    () => read(key),
    () => null,
  );
  const set = useCallback(
    (next: T) => {
      memory.set(key, next);
      try {
        localStorage.setItem(key, next);
      } catch {}
      listeners.forEach((notify) => notify());
    },
    [key],
  );
  return [options.find((option) => option === value) ?? fallback, set] as const;
}
