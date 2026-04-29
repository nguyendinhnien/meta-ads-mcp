"use client";

import { useCallback, useEffect, useState } from "react";

export type ReasoningMode = "v1" | "v2";

const STORAGE_KEY = "globalChat.reasoningMode";
const DEFAULT_MODE: ReasoningMode = "v2";

function readStored(): ReasoningMode {
  if (typeof window === "undefined") return DEFAULT_MODE;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw === "v1" || raw === "v2" ? raw : DEFAULT_MODE;
}

/**
 * Single switch controlling both:
 *   - which agent-api version /chat is hit (v1 vs v2),
 *   - whether reasoning + tool-call expandos render in the chat thread.
 *
 * Default v2 (full reasoning loop visible). Persists per-browser via
 * localStorage; cross-tab sync via the `storage` event so toggling in one
 * tab updates the other immediately.
 */
export function useReasoningMode() {
  const [mode, setModeState] = useState<ReasoningMode>(DEFAULT_MODE);

  useEffect(() => {
    setModeState(readStored());
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = e.newValue === "v1" || e.newValue === "v2" ? e.newValue : DEFAULT_MODE;
      setModeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setMode = useCallback((next: ReasoningMode) => {
    setModeState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
  }, []);

  return {
    mode,
    setMode,
    enabled: mode === "v2",
  };
}
