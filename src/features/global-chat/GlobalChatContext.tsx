"use client";
import { createContext, useContext, useState } from "react";
import type { GlobalChatAgentContext } from "./global-chat-contract";

interface GlobalChatContextValue {
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;
  agentContext: GlobalChatAgentContext | null;
  setAgentContext: (value: GlobalChatAgentContext | null) => void;
}

const GlobalChatContext = createContext<GlobalChatContextValue>({
  isChatOpen: false,
  openChat: () => {},
  closeChat: () => {},
  agentContext: null,
  setAgentContext: () => {},
});

export function GlobalChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [agentContext, setAgentContext] = useState<GlobalChatAgentContext | null>(null);
  return (
    <GlobalChatContext.Provider
      value={{
        isChatOpen,
        openChat: () => setIsChatOpen(true),
        closeChat: () => setIsChatOpen(false),
        agentContext,
        setAgentContext,
      }}
    >
      {children}
    </GlobalChatContext.Provider>
  );
}

export function useGlobalChat() {
  return useContext(GlobalChatContext);
}
