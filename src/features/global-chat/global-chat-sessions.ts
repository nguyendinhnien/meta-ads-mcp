"use client";

import { useCallback, useState } from "react";
import type { ChatMessage, SessionMeta } from "@/features/agent-chat/agent-chat-types";

const SESSIONS_INDEX_KEY = "global_chat_sessions_index";
const MAX_SESSIONS = 10;

function sessionKey(id: string) { return `global_chat_session_${id}`; }

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadIndex(): SessionMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSIONS_INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveIndex(index: SessionMeta[]) {
  try { localStorage.setItem(SESSIONS_INDEX_KEY, JSON.stringify(index)); } catch {}
}

export function loadGlobalSessionMessages(id: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(sessionKey(id));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as ChatMessage[] : [];
  } catch { return []; }
}

export function saveGlobalSessionMessages(id: string, messages: ChatMessage[]) {
  try {
    const clean = messages.map(({ isStreaming: _s, ...m }) => m);
    localStorage.setItem(sessionKey(id), JSON.stringify(clean));
  } catch {}
}

function createSessionEntry(): SessionMeta {
  const id = generateId();
  return { id, title: "New chat", updatedAt: Date.now() };
}

export function useGlobalChatSessions() {
  const [sessions, setSessions] = useState<SessionMeta[]>(() => {
    const idx = loadIndex();
    if (idx.length > 0) return idx;
    const initial = createSessionEntry();
    saveIndex([initial]);
    return [initial];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    const idx = loadIndex();
    if (idx.length > 0) return idx[0].id;
    const initial = createSessionEntry();
    saveIndex([initial]);
    return initial.id;
  });

  const createSession = useCallback((): string => {
    const meta = createSessionEntry();
    setSessions((prev) => {
      const updated = [meta, ...prev];
      if (updated.length > MAX_SESSIONS) {
        const removed = updated.slice(MAX_SESSIONS);
        removed.forEach((s) => { try { localStorage.removeItem(sessionKey(s.id)); } catch {} });
        const pruned = updated.slice(0, MAX_SESSIONS);
        saveIndex(pruned);
        return pruned;
      }
      saveIndex(updated);
      return updated;
    });
    setActiveSessionId(meta.id);
    return meta.id;
  }, []);

  const deleteSession = useCallback((id: string) => {
    try { localStorage.removeItem(sessionKey(id)); } catch {}
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveIndex(updated);
      return updated;
    });
  }, []);

  const updateSessionTitle = useCallback((id: string, title: string) => {
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, title } : s));
      saveIndex(updated);
      return updated;
    });
  }, []);

  const updateSessionTimestamp = useCallback((id: string) => {
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, updatedAt: Date.now() } : s));
      saveIndex(updated);
      return updated;
    });
  }, []);

  return { sessions, activeSessionId, setActiveSessionId, createSession, deleteSession, updateSessionTitle, updateSessionTimestamp };
}
