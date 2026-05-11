"use client";

import { useRouter } from "next/navigation";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useKeys } from "@/providers/keys-provider";

import { useGlobalChatSessions } from "../global-chat-sessions";
import { ChatSidebar } from "./ChatSidebar";

interface Props {
  children: React.ReactNode;
}

/**
 * Shared shell for non-chat global routes (currently /agents; Sprint 8
 * will migrate /knowledge here too). Mirrors the chat composer's
 * SidebarProvider + ChatSidebar so the operator never loses session list
 * context when they pop over to manage agents — only the inset content
 * changes. Navigation hooks route session-affecting actions back to the
 * chat surface where the message thread lives.
 */
export function ChatGlobalShell({ children }: Props) {
  const router = useRouter();
  const { keys } = useKeys();
  const userKey = keys.userInfo?.email ?? "";
  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
    deleteSession,
    updateSessionTitle,
    pinSession,
  } = useGlobalChatSessions(userKey);

  const goToChat = (sessionId?: string) => {
    if (sessionId) setActiveSessionId(sessionId);
    router.push(sessionId ? `/v2/chat?session=${encodeURIComponent(sessionId)}` : "/v2/chat");
  };

  return (
    <SidebarProvider>
      <ChatSidebar
        sessions={sessions}
        activeId={activeSessionId}
        onSelect={(id) => goToChat(id)}
        onNew={() => {
          const id = createSession();
          goToChat(id);
        }}
        onDelete={deleteSession}
        onTogglePin={pinSession}
        onRename={updateSessionTitle}
      />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}
