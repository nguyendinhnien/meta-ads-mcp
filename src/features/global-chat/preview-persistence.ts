"use client";

// Preview state survives F5 per-session so the user doesn't lose an
// in-flight review after an accidental refresh. Keyed by userKey + sessionId
// to mirror the messages persistence scheme in global-chat-sessions.ts —
// switching session or signing in as a different user never leaks state.

import type { CampaignManagePreviewPayload } from "./global-chat-contract";
import { safeGetItem, safeRemoveItem, safeSetItem } from "./lib/chat-storage";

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
  if (!sessionId) return null;
  const raw = safeGetItem(storageKey(userKey, sessionId));
  try {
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
  if (!sessionId) return;
  if (!state.activeId && Object.keys(state.artifacts).length === 0) {
    safeRemoveItem(storageKey(userKey, sessionId));
    return;
  }
  safeSetItem(storageKey(userKey, sessionId), JSON.stringify(state), () => {
    // Quota fallback: drop the artifact whose JSON serialization is the
    // heaviest (base64 thumbnails in list_preview rows can easily blow past
    // 2 MB). Keep the active one — losing it would defeat the persistence
    // purpose. If the active is the heaviest, give up and let the toast warn.
    let heaviestId: string | null = null;
    let heaviestSize = 0;
    for (const [id, artifact] of Object.entries(state.artifacts)) {
      if (id === state.activeId) continue;
      const size = JSON.stringify(artifact).length;
      if (size > heaviestSize) {
        heaviestSize = size;
        heaviestId = id;
      }
    }
    if (heaviestId) delete state.artifacts[heaviestId];
  });
}

export function clearStoredPreviewState(userKey: string, sessionId: string) {
  if (!sessionId) return;
  safeRemoveItem(storageKey(userKey, sessionId));
}
