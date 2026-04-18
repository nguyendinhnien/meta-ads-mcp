"use client";
import { createContext, useCallback, useContext, useState } from "react";
import type {
  CampaignManagePreviewPayload,
  ClarificationRequest,
} from "./global-chat-contract";

interface GlobalChatContextValue {
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;

  // Preview state
  activePreviewId: string | null;
  setActivePreviewId: (id: string | null) => void;
  previewArtifacts: Record<string, CampaignManagePreviewPayload>;
  upsertPreviewArtifact: (id: string, payload: CampaignManagePreviewPayload) => void;
  clearPreviewState: () => void;

  // Clarification state
  clarificationRequest: ClarificationRequest | null;
  setClarificationRequest: (req: ClarificationRequest | null) => void;
}

const GlobalChatContext = createContext<GlobalChatContextValue>({
  isChatOpen: false,
  openChat: () => {},
  closeChat: () => {},
  activePreviewId: null,
  setActivePreviewId: () => {},
  previewArtifacts: {},
  upsertPreviewArtifact: () => {},
  clearPreviewState: () => {},
  clarificationRequest: null,
  setClarificationRequest: () => {},
});

export function GlobalChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [previewArtifacts, setPreviewArtifacts] = useState<Record<string, CampaignManagePreviewPayload>>({});
  const [clarificationRequest, setClarificationRequest] = useState<ClarificationRequest | null>(null);

  const upsertPreviewArtifact = useCallback((id: string, payload: CampaignManagePreviewPayload) => {
    setPreviewArtifacts((prev) => ({ ...prev, [id]: payload }));
  }, []);

  const clearPreviewState = useCallback(() => {
    setActivePreviewId(null);
    setPreviewArtifacts({});
    setClarificationRequest(null);
  }, []);

  return (
    <GlobalChatContext.Provider
      value={{
        isChatOpen,
        openChat: () => setIsChatOpen(true),
        closeChat: () => setIsChatOpen(false),
        activePreviewId,
        setActivePreviewId,
        previewArtifacts,
        upsertPreviewArtifact,
        clearPreviewState,
        clarificationRequest,
        setClarificationRequest,
      }}
    >
      {children}
    </GlobalChatContext.Provider>
  );
}

export function useGlobalChat() {
  return useContext(GlobalChatContext);
}
