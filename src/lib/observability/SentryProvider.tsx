"use client";

import { useEffect } from "react";
import { initChatSentry } from "./sentry-chat";

/**
 * Mounts the chat-scope Sentry init on the client. Safe to render server-side
 * — the init helper short-circuits on the server and on missing DSN, so
 * RootLayout can include this unconditionally.
 */
export function SentryProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    initChatSentry();
  }, []);
  return <>{children}</>;
}
