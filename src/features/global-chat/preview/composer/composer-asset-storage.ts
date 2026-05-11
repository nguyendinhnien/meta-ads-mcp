"use client";

// Composer creative thumbnails survive close → re-open within the same chat
// session so an agent prefill that lands the user on Step 3 doesn't lose its
// thumbnails the moment the user backs out and re-enters the form.
// Keyed by userKey + sessionId to mirror preview-persistence.ts; clearing
// happens after a successful submit so the next campaign starts blank.

import type { AssetConfig } from "@/lib/types";

export interface PersistedComposerAssets {
  sharedAssets: AssetConfig[];
  assetsBySlot: Record<string, AssetConfig[]>;
}

function storageKey(persistenceKey: string): string {
  return `global_chat_composer_assets:${persistenceKey}`;
}

export function loadComposerAssets(
  persistenceKey: string | undefined,
): PersistedComposerAssets | null {
  if (typeof window === "undefined") return null;
  if (!persistenceKey) return null;
  try {
    const raw = localStorage.getItem(storageKey(persistenceKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedComposerAssets;
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.sharedAssets)) return null;
    if (!parsed.assetsBySlot || typeof parsed.assetsBySlot !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveComposerAssets(
  persistenceKey: string | undefined,
  data: PersistedComposerAssets,
) {
  if (typeof window === "undefined") return;
  if (!persistenceKey) return;
  const empty =
    data.sharedAssets.length === 0 && Object.keys(data.assetsBySlot).length === 0;
  try {
    if (empty) {
      localStorage.removeItem(storageKey(persistenceKey));
      return;
    }
    localStorage.setItem(storageKey(persistenceKey), JSON.stringify(data));
  } catch {
    // Quota exceeded / serialization failed — composer still works without
    // persistence; we just lose the round-trip benefit.
  }
}

export function clearComposerAssets(persistenceKey: string | undefined) {
  if (typeof window === "undefined") return;
  if (!persistenceKey) return;
  try {
    localStorage.removeItem(storageKey(persistenceKey));
  } catch {}
}
