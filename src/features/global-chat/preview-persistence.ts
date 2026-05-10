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

    // ui_action is a one-shot trigger emitted live by the agent (e.g.
    // open_duplicate_adset_wizard). It must NOT auto-replay on session
    // load — without this strip, every reopen of an old chat re-popups
    // the wizard, which the operator sees as a UX bug. Strip it here;
    // the rest of the artifact (campaign_diff, list_preview, etc.) is
    // safe to rehydrate. Same goes for the active id if the active
    // artifact is ui_action-only — clear it so the pane lands on the
    // empty/welcome state instead of an orphan trigger.
    const sanitized: Record<string, CampaignManagePreviewPayload> = {};
    for (const [id, artifact] of Object.entries(parsed.artifacts)) {
      if (!artifact || typeof artifact !== "object") continue;
      const { ui_action: _droppedUiAction, ...rest } = artifact as
        & CampaignManagePreviewPayload
        & { ui_action?: unknown };
      sanitized[id] = rest as CampaignManagePreviewPayload;
    }
    let activeId = parsed.activeId;
    if (activeId) {
      const original = parsed.artifacts[activeId];
      const onlyUiAction =
        original &&
        typeof original === "object" &&
        Object.keys(original).every((k) => k === "previewId" || k === "ui_action");
      if (onlyUiAction) activeId = null;
    }
    return { artifacts: sanitized, activeId };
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
