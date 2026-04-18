"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChatMessage, SessionMeta } from "./chat-types";

const MAX_SESSIONS = 10;

// Scope A: localStorage session index is namespaced by user identity to stop
// cross-user leakage when multiple users sign in on the same browser.
// An empty userKey means "anonymous / not logged in" and produces its own
// namespace that never mixes with authenticated users.
function namespaceFor(userKey: string): string {
  return userKey || "anonymous";
}

function sessionsIndexKey(userKey: string): string {
  return `global_chat_sessions_index:${namespaceFor(userKey)}`;
}

function sessionKey(userKey: string, id: string): string {
  return `global_chat_session:${namespaceFor(userKey)}:${id}`;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadIndex(userKey: string): SessionMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(sessionsIndexKey(userKey));
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveIndex(userKey: string, index: SessionMeta[]) {
  try { localStorage.setItem(sessionsIndexKey(userKey), JSON.stringify(index)); } catch {}
}

export function loadGlobalSessionMessages(userKey: string, id: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(sessionKey(userKey, id));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as ChatMessage[] : [];
  } catch { return []; }
}

export function saveGlobalSessionMessages(userKey: string, id: string, messages: ChatMessage[]) {
  try {
    const clean = messages.map(({ isStreaming: _s, ...m }) => m);
    localStorage.setItem(sessionKey(userKey, id), JSON.stringify(clean));
  } catch {}
}

function createSessionEntry(): SessionMeta {
  const id = generateId();
  return { id, title: "New chat", updatedAt: Date.now() };
}

function bootstrapSessions(userKey: string): { sessions: SessionMeta[]; activeId: string } {
  const idx = loadIndex(userKey);
  if (idx.length > 0) return { sessions: idx, activeId: idx[0].id };
  const initial = createSessionEntry();
  saveIndex(userKey, [initial]);
  return { sessions: [initial], activeId: initial.id };
}

export function useGlobalChatSessions(userKey: string) {
  const [sessions, setSessions] = useState<SessionMeta[]>(() => bootstrapSessions(userKey).sessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => bootstrapSessions(userKey).activeId);

  // Reload when the signed-in user changes so nobody sees another user's list.
  useEffect(() => {
    const { sessions: next, activeId } = bootstrapSessions(userKey);
    setSessions(next);
    setActiveSessionId(activeId);
  }, [userKey]);

  const createSession = useCallback((): string => {
    const meta = createSessionEntry();
    setSessions((prev) => {
      const updated = [meta, ...prev];
      if (updated.length > MAX_SESSIONS) {
        const removed = updated.slice(MAX_SESSIONS);
        removed.forEach((s) => { try { localStorage.removeItem(sessionKey(userKey, s.id)); } catch {} });
        const pruned = updated.slice(0, MAX_SESSIONS);
        saveIndex(userKey, pruned);
        return pruned;
      }
      saveIndex(userKey, updated);
      return updated;
    });
    setActiveSessionId(meta.id);
    return meta.id;
  }, [userKey]);

  const deleteSession = useCallback((id: string) => {
    try { localStorage.removeItem(sessionKey(userKey, id)); } catch {}
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveIndex(userKey, updated);
      return updated;
    });
  }, [userKey]);

  const updateSessionTitle = useCallback((id: string, title: string) => {
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, title } : s));
      saveIndex(userKey, updated);
      return updated;
    });
  }, [userKey]);

  const updateSessionTimestamp = useCallback((id: string) => {
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, updatedAt: Date.now() } : s));
      saveIndex(userKey, updated);
      return updated;
    });
  }, [userKey]);

  return { sessions, activeSessionId, setActiveSessionId, createSession, deleteSession, updateSessionTitle, updateSessionTimestamp };
}
