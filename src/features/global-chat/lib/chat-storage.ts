/**
 * Quota-safe localStorage writes for the global-chat module. Shared by
 * global-chat-sessions.ts and preview-persistence.ts so both paths fall back
 * consistently when the browser refuses our write (private mode, quota cap).
 *
 * The contract: callers pass the key, the JSON-serializable payload, and an
 * optional `evict` callback the helper invokes once if the first set throws
 * QuotaExceededError. Returns the outcome so callers can toast/log.
 */

import { toast } from "sonner";
import { reportChatMessage } from "@/lib/observability/sentry-chat";

export type StorageWriteResult =
  | { ok: true; evicted: boolean }
  | { ok: false; reason: "quota" | "unavailable" };

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "QuotaExceededError" ||
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    err.message.toLowerCase().includes("quota")
  );
}

let quotaToastShown = false;

function notifyQuota() {
  if (quotaToastShown) return;
  quotaToastShown = true;
  try {
    toast.error("Bộ nhớ trình duyệt đầy — một số chat cũ không được lưu.", {
      description: "Anh có thể xoá session cũ để giải phóng dung lượng.",
      duration: 8000,
    });
  } catch {}
  reportChatMessage("chat.storage_quota_exceeded", "warning", {
    phase: "storage_write",
  });
  // Reset the gate after a minute so user gets reminded if it persists.
  setTimeout(() => { quotaToastShown = false; }, 60_000);
}

export function safeSetItem(
  key: string,
  value: string,
  evict?: () => void,
): StorageWriteResult {
  if (typeof window === "undefined") return { ok: false, reason: "unavailable" };
  try {
    localStorage.setItem(key, value);
    return { ok: true, evicted: false };
  } catch (err) {
    if (!isQuotaError(err)) {
      return { ok: false, reason: "unavailable" };
    }
    if (!evict) {
      notifyQuota();
      return { ok: false, reason: "quota" };
    }
    try {
      evict();
      localStorage.setItem(key, value);
      return { ok: true, evicted: true };
    } catch {
      notifyQuota();
      return { ok: false, reason: "quota" };
    }
  }
}

export function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeRemoveItem(key: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch {}
}
