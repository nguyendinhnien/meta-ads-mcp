"use client";

import { useEffect } from "react";
import { initChatSentry } from "./sentry-chat";

type IdleCallback = (cb: () => void, opts?: { timeout: number }) => number;
type CancelIdle = (handle: number) => void;

/**
 * Mounts the chat-scope Sentry init on the client. Safe to render server-side
 * — the init helper short-circuits on the server and on missing DSN, so
 * RootLayout can include this unconditionally.
 *
 * Init runs inside `requestIdleCallback` (with a 3s fallback timeout) so the
 * Sentry SDK doesn't block the first paint. We accept missing the first
 * 1–3s of in-flight errors in exchange for a snappier initial render —
 * errors that early are nearly always config issues that surface elsewhere.
 */
export function SentryProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as Window & {
      requestIdleCallback?: IdleCallback;
      cancelIdleCallback?: CancelIdle;
    };
    const idle = win.requestIdleCallback;
    if (typeof idle === "function") {
      const handle = idle(() => initChatSentry(), { timeout: 3000 });
      return () => win.cancelIdleCallback?.(handle);
    }
    // Safari fallback — yield to the next macrotask after a settled 1s.
    const timer = setTimeout(() => initChatSentry(), 1000);
    return () => clearTimeout(timer);
  }, []);
  return <>{children}</>;
}
