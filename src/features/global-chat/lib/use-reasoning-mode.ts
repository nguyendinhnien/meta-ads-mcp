"use client";

import { useCallback, useEffect, useState } from "react";

export type ReasoningMode = "v1" | "v2";

const STORAGE_KEY = "globalChat.reasoningMode";
// Same-tab broadcast: the native `storage` event only fires in OTHER tabs,
// so we dispatch this custom event after writing localStorage to keep every
// hook instance in the current tab (toggle, badge, chat fetch) in sync.
const CHANGE_EVENT = "globalChat.reasoningMode:change";
const DEFAULT_MODE: ReasoningMode = "v2";

function readStored(): ReasoningMode {
  if (typeof window === "undefined") return DEFAULT_MODE;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw === "v1" || raw === "v2" ? raw : DEFAULT_MODE;
}

/**
 * Selects which agent-api version `/chat` is hit (v1 legacy vs v2 reasoning
 * loop). Default v2. Persists per-browser via localStorage; cross-tab sync
 * via the `storage` event so toggling in one tab updates the other
 * immediately.
 *
 * Reasoning + tool-call expando rendering in `ChatMessages` is gated by the
 * presence of those fields on the message itself — v1 BE never emits them,
 * so no extra UI gate is needed here.
 */
export function useReasoningMode() {
  const [mode, setModeState] = useState<ReasoningMode>(DEFAULT_MODE);

  useEffect(() => {
    setModeState(readStored());
    const sync = () => setModeState(readStored());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setMode = useCallback((next: ReasoningMode) => {
    setModeState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    }
  }, []);

  return { mode, setMode };
}
