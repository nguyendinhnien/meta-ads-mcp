"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type {
  CampaignManagePreviewPayload,
  ClarificationRequest,
  ClarificationResponseValue,
  ComposerRedirect,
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
  // Accepts either a full payload or an updater (prev → next). Updater form
  // is required for any merger that depends on the previous payload — using
  // the value form with a stale closure-captured `previewArtifacts` causes
  // consecutive SSE events for the same preview_id to clobber each other
  // (e.g. artifact_meta wiping the list_rows that list_preview just wrote).
  upsertPreviewArtifact: (
    id: string,
    payloadOrUpdater:
      | CampaignManagePreviewPayload
      | ((prev: CampaignManagePreviewPayload | null) => CampaignManagePreviewPayload),
  ) => void;
  clearPreviewState: () => void;
  // Stashed list_preview id captured the moment a row action navigates the
  // active artifact away to an edit/duplicate preview. Used by the
  // BackToListBanner so the user can swap back without re-asking the agent.
  activeListId: string | null;
  setActiveListId: (id: string | null) => void;

  // Clarification state
  clarificationRequest: ClarificationRequest | null;
  setClarificationRequest: (req: ClarificationRequest | null) => void;
  clarificationAnswers: Map<string, ClarificationAnswer>;
  recordClarificationAnswers: (entries: ClarificationAnswer[]) => void;

  // Composer-redirect CTA — agent emits when CREATE brief is too vague to
  // handle inline. Card renders sticky-above-input until user clicks or
  // sends another message.
  composerRedirect: ComposerRedirect | null;
  setComposerRedirect: (req: ComposerRedirect | null) => void;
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
  activeListId: null,
  setActiveListId: () => {},
  clarificationRequest: null,
  setClarificationRequest: () => {},
  clarificationAnswers: new Map(),
  recordClarificationAnswers: () => {},
  composerRedirect: null,
  setComposerRedirect: () => {},
});

export function GlobalChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [previewArtifacts, setPreviewArtifacts] = useState<Record<string, CampaignManagePreviewPayload>>({});
  const [clarificationRequest, setClarificationRequest] = useState<ClarificationRequest | null>(null);
  const [clarificationAnswers, setClarificationAnswers] = useState<Map<string, ClarificationAnswer>>(() => new Map());
  const [composerRedirect, setComposerRedirect] = useState<ComposerRedirect | null>(null);
  const [activeListId, setActiveListId] = useState<string | null>(null);

  const upsertPreviewArtifact = useCallback<GlobalChatContextValue["upsertPreviewArtifact"]>(
    (id, payloadOrUpdater) => {
      setPreviewArtifacts((prev) => ({
        ...prev,
        [id]: typeof payloadOrUpdater === "function"
          ? payloadOrUpdater(prev[id] ?? null)
          : payloadOrUpdater,
      }));
    },
    [],
  );

  const clearPreviewState = useCallback(() => {
    setActivePreviewId(null);
    setPreviewArtifacts({});
    setClarificationRequest(null);
    setClarificationAnswers(new Map());
    setComposerRedirect(null);
    setActiveListId(null);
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
    activeListId,
    setActiveListId,
    clarificationRequest,
    setClarificationRequest,
    clarificationAnswers,
    recordClarificationAnswers,
    composerRedirect,
    setComposerRedirect,
  }), [
    isChatOpen, openChat, closeChat,
    activePreviewId, previewArtifacts, upsertPreviewArtifact, clearPreviewState,
    activeListId,
    clarificationRequest,
    clarificationAnswers, recordClarificationAnswers,
    composerRedirect,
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
