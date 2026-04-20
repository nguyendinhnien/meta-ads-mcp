"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type {
  CampaignManagePreviewPayload,
  ClarificationRequest,
  ClarificationResponseValue,
} from "./global-chat-contract";

// One entry per resolved clarification — keyed by question_id inside the
// Map below. The receipt-shape IntentReceipt reads these so user-confirmed
// picks (platform / audiences / budget / creative) show up as soon as the
// user answers, without waiting for the agent to call a tool that carries
// the resolved field in its input.
export type ClarificationAnswer = {
  question_id: string;
  label: string;
  value: ClarificationResponseValue;
};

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
  clarificationAnswers: Map<string, ClarificationAnswer>;
  recordClarificationAnswers: (entries: ClarificationAnswer[]) => void;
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
  clarificationAnswers: new Map(),
  recordClarificationAnswers: () => {},
});

export function GlobalChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [previewArtifacts, setPreviewArtifacts] = useState<Record<string, CampaignManagePreviewPayload>>({});
  const [clarificationRequest, setClarificationRequest] = useState<ClarificationRequest | null>(null);
  const [clarificationAnswers, setClarificationAnswers] = useState<Map<string, ClarificationAnswer>>(() => new Map());

  const upsertPreviewArtifact = useCallback((id: string, payload: CampaignManagePreviewPayload) => {
    setPreviewArtifacts((prev) => ({ ...prev, [id]: payload }));
  }, []);

  const clearPreviewState = useCallback(() => {
    setActivePreviewId(null);
    setPreviewArtifacts({});
    setClarificationRequest(null);
    setClarificationAnswers(new Map());
  }, []);

  const recordClarificationAnswers = useCallback((entries: ClarificationAnswer[]) => {
    if (entries.length === 0) return;
    setClarificationAnswers((prev) => {
      const next = new Map(prev);
      for (const entry of entries) next.set(entry.question_id, entry);
      return next;
    });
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
    clarificationAnswers,
    recordClarificationAnswers,
  }), [
    isChatOpen, openChat, closeChat,
    activePreviewId, previewArtifacts, upsertPreviewArtifact, clearPreviewState,
    clarificationRequest,
    clarificationAnswers, recordClarificationAnswers,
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
