"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, SessionMeta } from "./chat-types";
import { safeGetItem, safeRemoveItem, safeSetItem } from "./lib/chat-storage";

const MAX_SESSIONS = 50;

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
  const raw = safeGetItem(sessionsIndexKey(userKey));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as SessionMeta[] : [];
  } catch { return []; }
}

function saveIndex(userKey: string, index: SessionMeta[]) {
  safeSetItem(sessionsIndexKey(userKey), JSON.stringify(index), () => {
    // Quota path: drop the oldest unpinned session body to free space. Keep
    // the index entry so the user still sees the row in sidebar; only the
    // stored messages are evicted.
    const candidates = index
      .filter((s) => !s.isPinned)
      .sort((a, b) => (a.updatedAt ?? 0) - (b.updatedAt ?? 0));
    if (candidates.length === 0) return;
    safeRemoveItem(sessionKey(userKey, candidates[0].id));
  });
}

// Detect an orphan assistant bubble: created as a placeholder when sendMessage
// flipped isStreaming=true, but never got populated because the user F5'd
// mid-stream OR the agent's result event landed with no content/tools/meta.
// Rendering one of these produces an empty card in the chat thread, which
// looks like a broken state to the operator.
function isOrphanAssistant(m: ChatMessage): boolean {
  if (m.role !== "assistant") return false;
  if (m.content && m.content.length > 0) return false;
  if (m.errorMeta) return false;
  if (m.toolCalls && m.toolCalls.length > 0) return false;
  if (m.thinkingBlocks && m.thinkingBlocks.length > 0) return false;
  if (m.subAgents && m.subAgents.length > 0) return false;
  if (m.enforcementBadge) return false;
  if (m.resultMeta) return false;
  if (m.metadata?.queue_ref || m.metadata?.campaign_manage_url) return false;
  if (m.memoryRecalls && m.memoryRecalls.length > 0) return false;
  return true;
}

export function loadGlobalSessionMessages(userKey: string, id: string): ChatMessage[] {
  const raw = safeGetItem(sessionKey(userKey, id));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as ChatMessage[]).filter((m) => !isOrphanAssistant(m));
  } catch { return []; }
}

export function saveGlobalSessionMessages(userKey: string, id: string, messages: ChatMessage[]) {
  // Strip the transient isStreaming flag AND drop orphan empty assistants so
  // a subsequent reload never rehydrates a broken-looking empty card.
  const clean = messages
    .map(({ isStreaming: _s, ...m }) => m)
    .filter((m) => !isOrphanAssistant(m));
  safeSetItem(sessionKey(userKey, id), JSON.stringify(clean), () => {
    // Quota path: evict oldest unpinned OTHER session's body to make room
    // for the current write. Never touch the session we're actively saving.
    const index = loadIndex(userKey);
    const candidates = index
      .filter((s) => !s.isPinned && s.id !== id)
      .sort((a, b) => (a.updatedAt ?? 0) - (b.updatedAt ?? 0));
    if (candidates.length === 0) return;
    safeRemoveItem(sessionKey(userKey, candidates[0].id));
  });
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
  const raw = safeGetItem(sessionsIndexKey(userKey));
  if (!raw) return true;
  try {
    const idx = JSON.parse(raw) as SessionMeta[];
    if (!Array.isArray(idx) || idx.length === 0) return true;
    if (idx.length > 1) return false;
    const only = idx[0];
    if (only.title !== "New chat") return false;
    return !safeGetItem(sessionKey(userKey, only.id));
  } catch { return false; }
}

function migrateLegacyIndexInto(userKey: string) {
  if (typeof window === "undefined") return;
  const legacyIndexKey = "global_chat_sessions_index";
  const legacyRaw = safeGetItem(legacyIndexKey);
  if (!legacyRaw) return;
  if (!namespaceIsEmptyOrDefault(userKey)) return;
  try {
    const legacyIndex = JSON.parse(legacyRaw) as SessionMeta[];
    if (!Array.isArray(legacyIndex) || legacyIndex.length === 0) return;
    safeSetItem(sessionsIndexKey(userKey), legacyRaw);
    for (const s of legacyIndex) {
      const legacyMsg = safeGetItem(`global_chat_session_${s.id}`);
      if (legacyMsg) safeSetItem(sessionKey(userKey, s.id), legacyMsg);
      safeRemoveItem(`global_chat_session_${s.id}`);
    }
    safeRemoveItem(legacyIndexKey);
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

  // C7 — multi-tab sync. When another tab writes to our index/session keys,
  // re-hydrate so the sidebar stays in sync (delete in tab A → tab B drops
  // the row). Throttled to one refresh per 300 ms to avoid a storage-event
  // storm during another tab's bulk operations.
  const lastSyncRef = useRef<number>(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const ns = namespaceFor(userKey);
    const onStorage = (e: StorageEvent) => {
      if (!e.key) return;
      const indexPrefix = `global_chat_sessions_index:${ns}`;
      const sessionPrefix = `global_chat_session:${ns}:`;
      if (e.key !== indexPrefix && !e.key.startsWith(sessionPrefix)) return;
      const now = Date.now();
      if (now - lastSyncRef.current < 300) return;
      lastSyncRef.current = now;
      const next = loadIndex(userKey);
      if (next.length > 0) setSessions(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [userKey]);

  const createSession = useCallback((): string => {
    const meta = createSessionEntry();
    setSessions((prev) => {
      const updated = [meta, ...prev];
      const recents = updated.filter((s) => !s.isPinned);
      if (recents.length > MAX_SESSIONS) {
        // C6 — toast warning when MAX_SESSIONS triggers eviction so the
        // operator notices oldest unpinned sessions are about to disappear.
        const removed = recents.slice(MAX_SESSIONS);
        try {
          // Lazy require so SSR-safe (toast pulls in browser-only deps).
          if (typeof window !== "undefined") {
            void import("sonner").then(({ toast }) => {
              toast(
                `Đã đạt giới hạn ${MAX_SESSIONS} sessions — xoá session cũ nhất.`,
                { description: "Anh có thể ghim (pin) session quan trọng để không bị xoá tự động." },
              );
            });
          }
        } catch {}
        removed.forEach((s) => safeRemoveItem(sessionKey(userKey, s.id)));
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
    safeRemoveItem(sessionKey(userKey, id));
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
