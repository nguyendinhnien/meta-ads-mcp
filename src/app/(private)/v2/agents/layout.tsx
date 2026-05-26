"use client";

import { ChatGlobalShell } from "@/features/global-chat/shell/ChatGlobalShell";

// Agents Management — read access for any authenticated user. The page
// inset rides on top of the same chat-global sidebar (sessions + nav
// entries) so operators can toggle between chat and agents without
// losing context. Sprint 7 surfaces the static catalog; Sprint 8+ may
// gate Schedule actions per role once BE schedule CRUD ships.
export default function AgentsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <ChatGlobalShell>{children}</ChatGlobalShell>;
}
