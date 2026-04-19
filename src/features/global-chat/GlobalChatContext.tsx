"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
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

  const openChat = useCallback(() => setIsChatOpen(true), []);
  const closeChat = useCallback(() => setIsChatOpen(false), []);

  // Stable value object — prevents every consumer from re-rendering when
  // unrelated state changes. Provider sits at app root, so churn here has
  // wide blast radius (every SSE tick updating activePreviewId).
  const value = useMemo<GlobalChatContextValue>(() => ({
    isChatOpen,
    openChat,
    closeChat,
    activePreviewId,
    setActivePreviewId,
    previewArtifacts,
    upsertPreviewArtifact,
    clearPreviewState,
    clarificationRequest,
    setClarificationRequest,
  }), [
    isChatOpen, openChat, closeChat,
    activePreviewId, previewArtifacts, upsertPreviewArtifact, clearPreviewState,
    clarificationRequest,
  ]);

  return (
    <GlobalChatContext.Provider value={value}>
      {children}
    </GlobalChatContext.Provider>
  );
}

export function useGlobalChat() {
  return useContext(GlobalChatContext);
}
