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

// One-time migration: older builds wrote sessions to unnamespaced keys
// (`global_chat_sessions_index`, `global_chat_session_<id>`). Move that
// legacy blob into the current user's namespace when the user hasn't built
// up any real chat history yet (namespace empty OR only holds the default
// "New chat" placeholder with no saved messages).
//
// Risk: first user to log in after the upgrade claims the legacy data even
// if it belonged to someone else on the same browser. Accepted tradeoff —
// internal tool, small user count, full isolation lands with BE-backed
// sessions in scope B.
function namespaceIsEmptyOrDefault(userKey: string): boolean {
  const raw = localStorage.getItem(sessionsIndexKey(userKey));
  if (!raw) return true;
  try {
    const idx = JSON.parse(raw) as SessionMeta[];
    if (!Array.isArray(idx) || idx.length === 0) return true;
    if (idx.length > 1) return false;
    const only = idx[0];
    if (only.title !== "New chat") return false;
    return !localStorage.getItem(sessionKey(userKey, only.id));
  } catch { return false; }
}

function migrateLegacyIndexInto(userKey: string) {
  if (typeof window === "undefined") return;
  const legacyIndexKey = "global_chat_sessions_index";
  const legacyRaw = localStorage.getItem(legacyIndexKey);
  if (!legacyRaw) return;
  if (!namespaceIsEmptyOrDefault(userKey)) return;
  try {
    const legacyIndex = JSON.parse(legacyRaw) as SessionMeta[];
    if (!Array.isArray(legacyIndex) || legacyIndex.length === 0) return;
    localStorage.setItem(sessionsIndexKey(userKey), legacyRaw);
    for (const s of legacyIndex) {
      const legacyMsg = localStorage.getItem(`global_chat_session_${s.id}`);
      if (legacyMsg) localStorage.setItem(sessionKey(userKey, s.id), legacyMsg);
      localStorage.removeItem(`global_chat_session_${s.id}`);
    }
    localStorage.removeItem(legacyIndexKey);
  } catch {}
}

function bootstrapSessions(userKey: string): { sessions: SessionMeta[]; activeId: string } {
  migrateLegacyIndexInto(userKey);
  const idx = loadIndex(userKey);
  if (idx.length > 0) return { sessions: idx, activeId: idx[0].id };
  const initial = createSessionEntry();
  saveIndex(userKey, [initial]);
  return { sessions: [initial], activeId: initial.id };
}

export function useGlobalChatSessions(userKey: string) {
  // Single bootstrap call shared by both useState initializers — avoids
  // running migrateLegacyIndexInto + loadIndex twice on mount.
  const initial = bootstrapSessions(userKey);
  const [sessions, setSessions] = useState<SessionMeta[]>(initial.sessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initial.activeId);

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
      const recents = updated.filter((s) => !s.isPinned);
      if (recents.length > MAX_SESSIONS) {
        const removed = recents.slice(MAX_SESSIONS);
        removed.forEach((s) => { try { localStorage.removeItem(sessionKey(userKey, s.id)); } catch {} });
        const removedIds = new Set(removed.map((s) => s.id));
        const pruned = updated.filter((s) => !removedIds.has(s.id));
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

  const pinSession = useCallback((id: string, pinned: boolean) => {
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, isPinned: pinned } : s));
      saveIndex(userKey, updated);
      return updated;
    });
  }, [userKey]);

  return { sessions, activeSessionId, setActiveSessionId, createSession, deleteSession, updateSessionTitle, updateSessionTimestamp, pinSession };
}
