"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useScheduleList } from "./use-schedule-list";

export const SEEN_STORAGE_KEY = "globalChat.seenAutoSessions";
export const SEEN_CAP = 200;
const CHANGE_EVENT = "globalChat.seenAutoSessions:change";

interface SeenStored {
  ids: string[];
  updatedAt: number;
}

function readSeen(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SeenStored;
    return Array.isArray(parsed?.ids) ? parsed.ids : [];
  } catch {
    return [];
  }
}

function writeSeen(ids: string[]): void {
  if (typeof window === "undefined") return;
  const capped = ids.length > SEEN_CAP ? ids.slice(ids.length - SEEN_CAP) : ids;
  const payload: SeenStored = { ids: capped, updatedAt: Date.now() };
  window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(payload));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getSnapshot(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(SEEN_STORAGE_KEY) ?? "";
}

export interface AutoSessionFlags {
  autoSessionIds: Set<string>;
  unreadAutoIds: Set<string>;
  markRead: (sessionId: string) => void;
}

export function useAutoSessionFlags(): AutoSessionFlags {
  const list = useScheduleList();
  const storeSnapshot = useSyncExternalStore(subscribe, getSnapshot, () => "");

  const autoSessionIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of list.items) {
      if (s.inboxSessionId) set.add(s.inboxSessionId);
    }
    return set;
  }, [list.items]);

  const seenSet = useMemo(() => {
    void storeSnapshot;
    return new Set(readSeen());
  }, [storeSnapshot]);

  const unreadAutoIds = useMemo(() => {
    const set = new Set<string>();
    for (const id of autoSessionIds) {
      if (!seenSet.has(id)) set.add(id);
    }
    return set;
  }, [autoSessionIds, seenSet]);

  const markRead = useCallback((sessionId: string) => {
    if (!sessionId) return;
    const current = readSeen();
    if (current.includes(sessionId)) return;
    writeSeen([...current, sessionId]);
  }, []);

  return { autoSessionIds, unreadAutoIds, markRead };
}
