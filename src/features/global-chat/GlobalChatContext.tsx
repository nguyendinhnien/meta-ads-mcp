"use client";
import { createContext, useContext, useState } from "react";

interface GlobalChatContextValue {
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;
}

const GlobalChatContext = createContext<GlobalChatContextValue>({
  isChatOpen: false,
  openChat: () => {},
  closeChat: () => {},
});

export function GlobalChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  return (
    <GlobalChatContext.Provider
      value={{
        isChatOpen,
        openChat: () => setIsChatOpen(true),
        closeChat: () => setIsChatOpen(false),
      }}
    >
      {children}
    </GlobalChatContext.Provider>
  );
}

export function useGlobalChat() {
  return useContext(GlobalChatContext);
}
