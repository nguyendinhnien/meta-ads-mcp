"use client";

import { useCallback, useState } from "react";

import type { ChatMessage, SessionMeta } from "../agent-chat-types";

const SESSIONS_INDEX_KEY = "agent_chat_sessions_index";
const MAX_SESSIONS = 10;

export function sessionStorageKey(id: string) {
  return `agent_chat_session_${id}`;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadIndex(): SessionMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSIONS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveIndex(index: SessionMeta[]) {
  try {
    localStorage.setItem(SESSIONS_INDEX_KEY, JSON.stringify(index));
  } catch {
    // ignore
  }
}

export function loadSessionMessages(id: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(sessionStorageKey(id));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Migrate old toolEvents → toolCalls
    return parsed.map((msg: Record<string, unknown>) => {
      if (Array.isArray(msg.toolEvents) && !msg.toolCalls) {
        const { toolEvents, ...rest } = msg;
        return { ...rest, toolCalls: (toolEvents as string[]).map((name) => ({ name, isRunning: false })) };
      }
      return msg;
    }) as ChatMessage[];
  } catch {
    return [];
  }
}

export function saveSessionMessages(id: string, messages: ChatMessage[]) {
  try {
    const clean = messages.map(({ isStreaming: _s, ...m }) => m);
    localStorage.setItem(sessionStorageKey(id), JSON.stringify(clean));
  } catch {
    // ignore
  }
}

export function useAgentChatSessions() {
  const [sessions, setSessions] = useState<SessionMeta[]>(() => loadIndex());

  const createSession = useCallback((): string => {
    const id = generateId();
    const meta: SessionMeta = { id, title: "New chat", updatedAt: Date.now() };
    setSessions((prev) => {
      const updated = [meta, ...prev];
      // Prune oldest if over limit
      if (updated.length > MAX_SESSIONS) {
        const removed = updated.slice(MAX_SESSIONS);
        removed.forEach((s) => {
          try {
            localStorage.removeItem(sessionStorageKey(s.id));
          } catch {
            // ignore
          }
        });
        const pruned = updated.slice(0, MAX_SESSIONS);
        saveIndex(pruned);
        return pruned;
      }
      saveIndex(updated);
      return updated;
    });
    return id;
  }, []);

  const deleteSession = useCallback((id: string) => {
    try {
      localStorage.removeItem(sessionStorageKey(id));
    } catch {
      // ignore
    }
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

  return { sessions, createSession, deleteSession, updateSessionTitle, updateSessionTimestamp };
}
