"use client";

// Preview state survives F5 per-session so the user doesn't lose an
// in-flight review after an accidental refresh. Keyed by userKey + sessionId
// to mirror the messages persistence scheme in global-chat-sessions.ts —
// switching session or signing in as a different user never leaks state.

import type { CampaignManagePreviewPayload } from "./global-chat-contract";

export interface PersistedPreviewState {
  artifacts: Record<string, CampaignManagePreviewPayload>;
  activeId: string | null;
}

function namespaceFor(userKey: string): string {
  return userKey || "anonymous";
}

function storageKey(userKey: string, sessionId: string): string {
  return `global_chat_preview:${namespaceFor(userKey)}:${sessionId}`;
}

export function loadPreviewState(
  userKey: string,
  sessionId: string,
): PersistedPreviewState | null {
  if (typeof window === "undefined") return null;
  if (!sessionId) return null;
  try {
    const raw = localStorage.getItem(storageKey(userKey, sessionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedPreviewState;
    if (!parsed || typeof parsed !== "object") return null;
    if (!parsed.artifacts || typeof parsed.artifacts !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePreviewState(
  userKey: string,
  sessionId: string,
  state: PersistedPreviewState,
) {
  if (typeof window === "undefined") return;
  if (!sessionId) return;
  const empty = !state.activeId && Object.keys(state.artifacts).length === 0;
  try {
    if (empty) {
      localStorage.removeItem(storageKey(userKey, sessionId));
      return;
    }
    localStorage.setItem(storageKey(userKey, sessionId), JSON.stringify(state));
  } catch {}
}

export function clearStoredPreviewState(userKey: string, sessionId: string) {
  if (typeof window === "undefined") return;
  if (!sessionId) return;
  try {
    localStorage.removeItem(storageKey(userKey, sessionId));
  } catch {}
}
