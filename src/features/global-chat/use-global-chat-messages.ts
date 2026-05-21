"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getListAssetsApi } from "@/lib/api";
import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type { ChatMessage, EnforcementBadgeSlot } from "./chat-types";
import type {
  DecisionAttemptEvent,
  DecisionEventEscalationEvent,
} from "@/lib/types/decision-event";
import type {
  PrincipleCitation,
  MemoryCaseCitation,
} from "@/lib/types/memory-citation";
import type { MemoryRecall } from "@/lib/types/memory-recall";
import { CONFIRM_PUBLISH_MESSAGE } from "./chat-commands";
import type {
  CampaignManagePreviewEvent,
  ClarificationRequest,
  ClarificationResponseValue,
  ComposerRedirect,
} from "./global-chat-contract";
import { useGlobalChat, type ClarificationAnswer } from "./GlobalChatContext";
import { useAgentScope } from "./lib/use-agent-scope";
import { useModelSettings } from "./lib/use-model-settings";
import { loadGlobalSessionMessages, saveGlobalSessionMessages } from "./global-chat-sessions";
import { fetchWithRetry, mapNetworkError } from "./lib/network-errors";
import { fetchSessionHistory } from "./lib/session-history-api";
import { openSseStream } from "./lib/sse-stream";
import {
  isKnownStreamEventType,
  shouldRenderForTab,
  type StreamEvent,
} from "./lib/stream-event-types";
import { reduceStreamEvent } from "./lib/stream-reducer";
import {
  useClarificationQueue,
  type ClarificationResponseBody,
} from "./lib/clarification-queue";
import {
  decomposePreviewBundle,
  extractCanonicalScopeFromToolResult,
  extractCampaignCodeFromContent,
  extractClarificationFromToolResult,
  extractComposerRedirectFromToolResult,
  unwrapToolResultTextBlocks,
} from "./tool-result-extractors";
// Preserve the original export surface — external tests previously imported
// `decomposePreviewBundle` / `extractComposerRedirectFromToolResult` from
// `./use-global-chat-messages` and we'd rather keep their import paths
// stable than churn unrelated files.
export {
  decomposePreviewBundle,
  extractComposerRedirectFromToolResult,
} from "./tool-result-extractors";
import {
  addChatBreadcrumb,
  reportChatError,
  reportChatMessage,
  resetChatBreadcrumbBudget,
  setChatScope,
} from "@/lib/observability/sentry-chat";
import { firstNonBlank } from "./query-context";
import { isPreviewEmittingTool } from "./preview-tool-contract";
import { selectWorkspaceContextCatalog } from "./preview/composer/catalog-selectors";
import { summaryLabel } from "./preview/shared/widgets/clarification-value";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

const MAX_MESSAGES = 20;

const TAB_ID_STORAGE_KEY = "globalChat.tabId";

// Text-extraction + reducer helpers moved to ./lib/stream-reducer
// so the reducer can stay pure and unit-testable in isolation.

// PendingClarificationResponse + the backoff schedule moved to
// ./lib/clarification-queue. The hook composes useClarificationQueue
// below; type imports above pull in the request payload shape.

/**
 * Per-browser-tab UUID required by BE V2 turn endpoint (NIE-37 ship
 * 2026-05-10) to disambiguate concurrent connections of the same
 * session. Stored in sessionStorage so it survives in-tab navigations
 * but not duplicated tabs / new tabs.
 */
function getOrCreateTabId(): string {
  if (typeof window === "undefined") return "00000000-0000-0000-0000-000000000000";
  let id = window.sessionStorage.getItem(TAB_ID_STORAGE_KEY);
  if (!id) {
    id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.sessionStorage.setItem(TAB_ID_STORAGE_KEY, id);
  }
  return id;
}

function extractSessionIdFromStreamUrl(streamUrl: string): string | null {
  const matched = /\/stream\/sessions\/([^/?#]+)/.exec(streamUrl);
  if (!matched?.[1]) return null;
  try {
    return decodeURIComponent(matched[1]);
  } catch {
    return matched[1];
  }
}

function trimMessages(messages: ChatMessage[]): ChatMessage[] {
  if (messages.length <= MAX_MESSAGES) return messages;
  return messages.slice(messages.length - MAX_MESSAGES);
}


function mergeCitations(
  last: ChatMessage,
  event: { cited_principles?: unknown; cited_cases?: unknown },
): Partial<Pick<ChatMessage, "citedPrinciples" | "citedCases">> {
  const patch: Partial<Pick<ChatMessage, "citedPrinciples" | "citedCases">> = {};
  if (Array.isArray(event.cited_principles) && event.cited_principles.length > 0) {
    patch.citedPrinciples = [
      ...(last.citedPrinciples ?? []),
      ...(event.cited_principles as PrincipleCitation[]),
    ];
  }
  if (Array.isArray(event.cited_cases) && event.cited_cases.length > 0) {
    patch.citedCases = [
      ...(last.citedCases ?? []),
      ...(event.cited_cases as MemoryCaseCitation[]),
    ];
  }
  return patch;
}

interface UseGlobalChatMessagesOptions {
  sessionId: string;
  userKey: string;
  onTitleUpdate?: (id: string, title: string) => void;
  onTimestampUpdate?: (id: string) => void;
  onPreview?: (payload: CampaignManagePreviewEvent) => void;
}

type AgentTransportState = {
  sessionId: string | null;
  streamUrl: string | null;
};

type EnsureAgentSessionOptions = {
  workspaceCode?: string | null;
  adAccountId?: string | null;
  signal?: AbortSignal;
  force?: boolean;
};

export function useGlobalChatMessages({
  sessionId,
  userKey,
  onTitleUpdate,
  onTimestampUpdate,
  onPreview,
}: UseGlobalChatMessagesOptions) {
  const { keys } = useKeys();
  const {
    selectedWorkspaceCode: selectedWorkspaceCode,
    selectedAdAccountId: selectedAdAccountId,
    resolveScope: resolveV2Scope,
  } = useV2Scope();
  const {
    setActivePreviewId,
    setClarificationRequest,
    clarificationRequest,
    recordClarificationAnswers,
    setComposerRedirect,
  } = useGlobalChat();
  const { scope: agentScope, clearAgent } = useAgentScope();
  const { settings: modelSettings } = useModelSettings();
  const { model, thinking, plan } = modelSettings;

  const adAccountId = firstNonBlank(selectedAdAccountId, keys.workspace?.manageAdAccounts?.[0]?.id);
  const workspaceCode = firstNonBlank(selectedWorkspaceCode, keys.workspace?.workspaceCode);

  const [recentAssets, setRecentAssets] = useState<Array<{ code: string; name: string; type: string }>>([]);
  useEffect(() => {
    let cancelled = false;
    if (!workspaceCode || !adAccountId) {
      setRecentAssets([]);
      return () => {
        cancelled = true;
      };
    }
    getListAssetsApi({ workspaceCode, adAccountId, limit: 20, view: "shared" })
      .then((res) => {
        if (cancelled) return;
        const items = res?.data?.records ?? res?.data?.items ?? res?.items ?? [];
        setRecentAssets(items.map((a: any) => ({
          code: a.asset_code ?? a.assetCode ?? "",
          name: a.asset_name ?? a.assetName ?? "",
          type: a.asset_type ?? a.assetType ?? "",
        })));
      })
      .catch(() => {
        if (!cancelled) setRecentAssets([]);
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceCode, adAccountId]);

  const workspaceContext = useMemo(() => ({
    ...selectWorkspaceContextCatalog(keys, workspaceCode),
    limits: keys.limits ?? [],
    ad_accounts: (keys.workspace?.manageAdAccounts ?? []).map((a) => ({ id: a.id, name: a.name, type: a.type })),
    assets: recentAssets,
  }), [keys, recentAssets, workspaceCode]);

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadGlobalSessionMessages(userKey, sessionId));
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  // BE emits `done` AFTER it drains the session lock — FE primary signal for
  // turn-end (better than `result`, which fires while is_active=True still).
  // Belt-and-suspenders: also enforce a small grace period after the `done`
  // (or whichever terminal event arrives) so any residual BE state has time
  // to flush before the next POST. Empirical: BE done lands ~200ms after
  // result; setting grace = 800ms keeps total budget under 1s without 409s.
  const lastTurnEndAtRef = useRef(0);
  const POST_GRACE_MS = 800;
  // Track WHY the active controller was aborted so the outer catch can
  // surface the right UX. Without this, POST /messages failures abort SSE
  // silently and the user sees a stuck empty bubble.
  // - "user": click Stop button
  // - "post_error": POST /messages returned non-OK
  // - "completion": result event arrived (happy path)
  // - "fatal": unrecoverable subscribe/network failure
  const abortReasonRef = useRef<"user" | "post_error" | "completion" | "fatal" | "discarded" | null>(null);
  const postErrorMetaRef = useRef<ChatMessage["errorMeta"] | null>(null);
  const agentTransportRef = useRef<AgentTransportState>({
    sessionId: null,
    streamUrl: null,
  });
  const sessionRegistrationPromiseRef = useRef<Promise<string> | null>(null);
  // Deduplicate replayed SSE envelopes across turns (BE can rebroadcast
  // prior-terminal frames to fresh subscribers on the same session).
  // Keep a small bounded set to avoid unbounded memory growth.
  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const seenEventOrderRef = useRef<string[]>([]);
  const MAX_SEEN_EVENT_IDS = 256;

  // PRD-09 §10 — pending memory clarifications waiting for operator response.
  // Populated when SSE delivers `clarification_request` with widget=memory
  // (only under reasoning v2). Drained inside sendClarificationResponse when
  // the matching `kind=memory` response is sent — we use the stored snapshot
  // to build the MemoryRecall entry attached to the in-flight assistant turn.
  const memoryClarificationPendingRef = useRef(
    new Map<string, {
      field_label: string;
      field_key?: string;
      default_value: string;
      default_source_ref?: string | null;
    }>(),
  );

  // Forward-declared at the hook top so useClarificationQueue can read the
  // latest `sendMessage` without depending on it directly (the actual
  // `sendMessage` useCallback is defined further down). The queue calls
  // `sendMessageRef.current(...)` from inside its setTimeout, so the ref
  // mutation done in the useLayoutEffect below keeps the binding fresh.
  const sendMessageRef = useRef<
    (text: string, opts: { clarificationResponse: ClarificationResponseBody }) => unknown
  >(() => {
    /* placeholder — replaced by useLayoutEffect once sendMessage is defined */
  });

  // Skip the persist effect on the commit that just switched sessions.
  // Without this, the persist effect reads the PREVIOUS session's messages
  // state (setMessages scheduled by the load effect hasn't committed yet)
  // and writes them under the NEW sessionId's localStorage key, poisoning
  // the empty draft with the old session's history.
  const justSwitchedRef = useRef(false);

  // Composed queue for clarification responses the user submits while the
  // agent's turn is still active (concurrent POST would hit BE's
  // is_active=True lock and return 409). The queue owns the pending ref
  // + backoff timer + drain-on-isStreaming-false effect.
  const clarificationQueue = useClarificationQueue({ isStreaming, sendMessageRef });

  // useLayoutEffect (not useEffect) so the messages flip commits before the
  // browser paints. Otherwise "New Chat" renders one frame with the new
  // sessionId but the previous session's messages still in state, and
  // ChatPreviewPane's IntentReceipt picks up the stale tools[] for an
  // instant flash of the old chat's receipt before resetting.
  useLayoutEffect(() => {
    setMessages(loadGlobalSessionMessages(userKey, sessionId));
    justSwitchedRef.current = true;
    agentTransportRef.current = { sessionId: null, streamUrl: null };
  }, [sessionId, userKey]);

  // F-01: kill any in-flight turn when the hook unmounts OR sessionId/userKey
  // changes. Two real bugs this closes:
  //   - Route change away from /v2/chat → SSE reader kept running, fired
  //     setMessages against an unmounted tree, and the controller leaked.
  //   - Sidebar onSelect={setActiveSessionId} did not call abort() the way
  //     handleNewChat does, so an in-flight turn from session A continued
  //     mutating `messages` after the layout effect above loaded session B —
  //     old text bled into the fresh thread.
  // Reason "discarded" is distinct from "user" so the catch path can skip
  // the "Anh đã dừng" bubble: nothing belongs on a session the user has
  // already navigated away from.
  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortReasonRef.current = "discarded";
        abortRef.current.abort();
      }
    };
  }, [sessionId, userKey]);

  // BE history fallback. Inbox sessions land on this device with empty
  // localStorage because BE created them via a schedule run, not this
  // browser. When local is empty AND user is authenticated, fetch
  // GET /api/v2/sessions/{id}/messages and seed state. Functional
  // setMessages guards the race against the user typing their first
  // message during the fetch — if state is non-empty when the response
  // arrives, we keep the user's draft and discard the BE payload.
  useEffect(() => {
    const localMsgs = loadGlobalSessionMessages(userKey, sessionId);
    const hasStaleOrFailedLocalHistory = (() => {
      if (localMsgs.length === 0) return true;
      const last = localMsgs[localMsgs.length - 1];
      if (last.role === "user") return true;
      if (last.role === "assistant" && last.errorMeta) return true;
      return false;
    })();

    if (!hasStaleOrFailedLocalHistory) return;

    const accessToken = getAuthToken();
    if (!accessToken) return;
    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      try {
        const history = await fetchSessionHistory({
          baseUrl: generateBaseAgentApiUrl(),
          sessionId,
          accessToken,
          signal: controller.signal,
        });
        if (cancelled || history.length === 0) return;
        let seeded = false;
        setMessages((current) => {
          const hasNewInteraction = current.length > localMsgs.length || 
            (current.length > 0 && localMsgs.length > 0 && 
             current[current.length - 1].content !== localMsgs[localMsgs.length - 1].content);
          if (hasNewInteraction) return current;
          seeded = true;
          return history;
        });
        if (seeded) {
          saveGlobalSessionMessages(userKey, sessionId, history);
        }
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          console.warn("[global-chat] history fallback failed", err);
        }
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [sessionId, userKey]);

  useEffect(() => {
    if (justSwitchedRef.current) {
      justSwitchedRef.current = false;
      return;
    }
    if (!isStreaming && messages.length > 0) {
      saveGlobalSessionMessages(userKey, sessionId, messages);
    }
  }, [isStreaming, sessionId, userKey, messages]);

  const clearSession = useCallback(() => {
    saveGlobalSessionMessages(userKey, sessionId, []);
    setMessages([]);
  }, [sessionId, userKey]);

  // Shared lazy-registration path for chat turns and composer submits.
  // Composer can fire before the first message, so it needs an explicit
  // "ensure session exists in BE" API rather than relying on sendMessage.
  const ensureAgentSession = useCallback(async (
    options: EnsureAgentSessionOptions = {},
  ): Promise<string> => {
    const scopeWorkspaceCode = firstNonBlank(options.workspaceCode, workspaceCode);
    const scopeAdAccountId = firstNonBlank(options.adAccountId, adAccountId);
    if (options.force) {
      agentTransportRef.current = { sessionId: null, streamUrl: null };
      sessionRegistrationPromiseRef.current = null;
    }
    if (agentTransportRef.current.sessionId) {
      return agentTransportRef.current.sessionId;
    }
    if (sessionRegistrationPromiseRef.current) {
      return sessionRegistrationPromiseRef.current;
    }
    const registerPromise = (async () => {
      const accessToken = getAuthToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
      const tabId = getOrCreateTabId();
      let regRes: Response;
      try {
        regRes = await fetchWithRetry(
          `${generateBaseAgentApiUrl()}/sessions`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              session_id: sessionId,
              tab_id: tabId,
              ...(scopeWorkspaceCode ? { workspace_code: scopeWorkspaceCode } : {}),
              ...(scopeAdAccountId ? { ad_account_id: scopeAdAccountId } : {}),
            }),
            signal: options.signal,
          },
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") throw err;
        const mapped = mapNetworkError(err);
        throw new Error(mapped.message);
      }
      if (!regRes.ok) {
        const mapped = mapNetworkError(new Error(`HTTP (${regRes.status})`));
        throw new Error(mapped.message);
      }
      try {
        const reg = await regRes.json();
        const beId =
          (typeof reg?.session_id === "string" && reg.session_id) ||
          (typeof reg?.id === "string" && reg.id) ||
          sessionId;
        agentTransportRef.current.sessionId = beId;
        if (typeof reg?.stream_url === "string" && reg.stream_url.length > 0) {
          agentTransportRef.current.streamUrl = reg.stream_url;
        }
      } catch {
        agentTransportRef.current.sessionId = sessionId;
      }
      return agentTransportRef.current.sessionId ?? sessionId;
    })();
    sessionRegistrationPromiseRef.current = registerPromise;
    try {
      return await registerPromise;
    } finally {
      if (sessionRegistrationPromiseRef.current === registerPromise) {
        sessionRegistrationPromiseRef.current = null;
      }
    }
  }, [workspaceCode, adAccountId, sessionId]);

  const sendMessage = useCallback(async (
    text: string,
    options?: {
      lastPreviewId?: string;
      clarificationResponse?: {
        request_id: string;
        value?: ClarificationResponseValue;
        // Batch mode: one entry per sub-question, ordered like request.questions[].
        values?: Array<{ question_id: string; value: ClarificationResponseValue }>;
        // Legacy field kept alongside `value` for the choice case so pre-migration BE
        // continues to work. Drop once BE consumes `value` exclusively.
        choice?: string;
      };
    },
  ) => {
    const lastPreviewId = options?.lastPreviewId;
    const clarificationResponse = options?.clarificationResponse;
    if (inFlightRef.current || isStreaming) {
      if (clarificationResponse) {
        // Agent is still active (is_active=True) — a concurrent POST would
        // return 409. Queue the response; the drain useEffect fires it via
        // the normal sendMessage path once this turn's done event lands.
        clarificationQueue.storePending({ text, clarificationResponse });
        setClarificationRequest(null);
      }
      return;
    }
    // Claim the slot BEFORE awaiting the grace so a second rapid-fire send
    // hits the gate above instead of stacking.
    inFlightRef.current = true;
    const sinceLastTurn = lastTurnEndAtRef.current === 0 ? Infinity : Date.now() - lastTurnEndAtRef.current;
    if (sinceLastTurn < POST_GRACE_MS) {
      await new Promise((r) => setTimeout(r, POST_GRACE_MS - sinceLastTurn));
    }

    // Stale composer-redirect card from a previous turn auto-dismisses the
    // moment the user sends a new message — same lifecycle as clarification.
    setComposerRedirect(null);

    const userMsg: ChatMessage = { role: "user", content: text, createdAt: new Date().toISOString() };
    const history = trimMessages([...messages, userMsg]);
    setMessages(history);
    setIsStreaming(true);
    // Freeze agent scope at fetch start so chip switches mid-stream don't
    // change the URL/body of the in-flight request, and so the streaming
    // assistant message is tagged with the agent that actually answered.
    const snapshot = agentScope;

    const isFirstMessage = messages.length === 0;
    if (isFirstMessage && onTitleUpdate) {
      onTitleUpdate(sessionId, text.slice(0, 40));
    }

    // BE V2 owns conversation history (server-side session store), so
    // FE no longer ships `messages: outgoing[]` on the body. Kept the
    // local `messages` state for client-side rendering of the thread.

    setMessages([...history, {
      role: "assistant",
      content: "",
      toolCalls: [],
      thinkingBlocks: [],
      subAgents: [],
      isStreaming: true,
      respondedByAgentId: snapshot.activeAgentId,
      createdAt: new Date().toISOString(),
    }]);

    const controller = new AbortController();
    abortRef.current = controller;
    abortReasonRef.current = null;
    postErrorMetaRef.current = null;
    // Hoisted above try so the outer catch can attach it to Sentry events.
    const clientRequestId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    // D1 — captured the first time the BE emits trace_id (either as a
    // dedicated event or inside any event's metadata). Hoisted so the outer
    // catch can attach it to Sentry captures.
    let currentTraceId: string | undefined;
    // Fires if no SSE event arrives for 5 minutes straight — covers the case
    // where the connection stays open but BE silently finishes without the
    // result event reaching FE (e.g. long-running daily-review queries).
    let idleTimeoutId: ReturnType<typeof setTimeout> | null = null;
    const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
    const clearIdleTimeout = () => {
      if (idleTimeoutId !== null) {
        clearTimeout(idleTimeoutId);
        idleTimeoutId = null;
      }
    };
    const clearTurnTimers = () => {
      clearIdleTimeout();
    };
    const resetIdleTimeout = () => {
      clearIdleTimeout();
      idleTimeoutId = setTimeout(() => {
        if (!controller.signal.aborted) {
          postErrorMetaRef.current = {
            code: "sse_idle_timeout",
            retryable: true,
            message: "Lượt này mất quá lâu không có phản hồi. Thử lại nhé.",
          };
          abortReasonRef.current = "post_error";
          controller.abort();
        }
      }, IDLE_TIMEOUT_MS);
    };
    // D1/D3 — fresh per-turn Sentry budget + scope tags so each turn ships
    // with the right workspace/agent context regardless of chip changes.
    resetChatBreadcrumbBudget();
    setChatScope({
      workspaceCode,
      adAccountId,
      agentId: snapshot.activeAgentId,
    });
    addChatBreadcrumb("chat.turn", "turn.start", {
      session_id: sessionId,
      agent_id: snapshot.activeAgentId,
    });

    // BE emits `result` once the agent's final reply is ready (FE renders the
    // bubble immediately) but holds the session `is_active=True` until it
    // emits a separate `done` event after state drain. Closing SSE on
    // `result` triggers 409 on the next rapid POST — wait for `done`.
    // Safety: if BE drops `done` (older path, network blip), force-close
    // 3s after `result` so the turn doesn't hang.
    let doneFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      const accessToken = getAuthToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

      // V2 BE Sprint 6 W3 — agent fetches workspace catalog from PHP itself
      // (/v1/workspaces/?position=team + /v1/workspaces/{code}/), so FE drops
      // body.workspace_context and ships only user-driven assets at top-level.
      const contextField = recentAssets.length > 0 ? { assets: recentAssets } : {};

      // BE V2 Sprint 7 contract (NIE-37 ship 2026-05-10): turns are POSTed
      // to /api/v2/stream/sessions/{session_id}/messages and the response
      // streams back as SSE on the same connection. Body is V2-strict —
      // `content` (not `message`), `tab_id` (per-browser-tab UUID), and
      // optional chip fields game_name/campaign_ids/metric_window. Legacy
      // messages history is gone; BE infers tenant context from the DB session
      // bound during POST/PATCH /sessions.
      const tabId = getOrCreateTabId();

      // Lazy session registration. BE V2 stores workspace/ad-account on the
      // session row and uses that tenant context when resolving later
      // clarification_response payloads, so bind the current URL/default scope
      // at creation time. Without this, answers to raise_clarification can
      // fail with 403 clarification_tenant_mismatch even though the request_id
      // is valid.
      let turnSessionId: string;
      try {
        turnSessionId = await ensureAgentSession({ signal: controller.signal });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") throw err;
        const mapped = mapNetworkError(err);
        throw Object.assign(new Error(mapped.message), {
          __chatErrorMeta: { ...mapped, code: "session_register_failed" } satisfies ChatMessage["errorMeta"],
        });
      }

      // BE V2 split the chat round-trip into two channels:
      //   - GET  /stream/sessions/{id}?tab_id=…   → SSE subscribe (where
      //     all events flow back). Long-running response, status 200.
      //   - POST /stream/sessions/{id}/messages?agent=…  → command (BE
      //     returns 202 immediately and pushes events to the GET stream).
      // BE owner explicitly green-lit "song song" (BE buffers events
      // briefly so a subscriber landing right after the command still
      // catches them), so we open the SSE subscription first and fire
      // POST right after. The subscriber is aborted on the per-turn
      // result event so the hook can finish this sendMessage call.
      // EventSource can't carry an Authorization header, so use
      // fetch-event-source for the SSE channel while keeping POST /messages
      // as a normal fetch command.
      // Track tool_use id → tool name so we can inspect matching tool_result
      // content for preview bundles (BE workaround, see decomposePreviewBundle).
      const toolNameById = new Map<string, string>();
      let turnComplete = false;
      // BE broadcasts the prior turn's terminal `done` event (tab_id=null) to
      // any new SSE subscriber on the same session, so the second send in a
      // session previously received `connected` + stale `done` instantly and
      // FE aborted the POST before BE could process the new message — empty
      // bubble every 2nd turn. Gate terminal-event handling on "have we seen
      // any proof BE is processing THIS turn?" Any non-handshake event
      // (message_added echo, agent_thinking_started, content, result, etc.)
      // flips this; a naked `done` arriving before that proof is treated as
      // replay and ignored.
      let sawTurnEvent = false;
      // If the SSE socket closes right after subscribe (connected + stale done
      // replay) before any event from THIS turn lands, re-subscribe a few
      // times instead of finalizing the bubble as empty.
      const MAX_EARLY_STREAM_CLOSE_RECONNECTS = 2;
      let earlyStreamCloseReconnects = 0;
      let sawStaleTerminalReplay = false;
      // If the stream closes mid-turn before completion (e.g. due to gateway timeout)
      // but after we have seen proof of turn processing, attempt to reconnect and continue.
      const MAX_PREMATURE_CLOSE_RECONNECTS = 5;
      let prematureCloseReconnects = 0;
      let sawResultEvent = false;
      let sawTextEvent = false;
      // Inspect any incoming clarification (whether delivered as a top-level
      // SSE clarification_request event OR hoisted out of a tool_result of
      // mcp__campaign__raise_clarification) and stash a snapshot in the
      // pending map iff it's a V2 memory recall — sendClarificationResponse
      // drains it once the user picks accept / override.
      const trackMemoryClarification = (req: ClarificationRequest) => {
        if (
          req.widget === "memory" &&
          typeof req.default_value === "string" &&
          req.default_value.length > 0
        ) {
          memoryClarificationPendingRef.current.set(req.request_id, {
            field_label: req.field_label ?? req.field_key ?? "trường",
            field_key: req.field_key,
            default_value: req.default_value,
            default_source_ref: req.default_source_ref,
          });
        }
      };
      // Proof-of-turn classifier. Some events can be replayed from prior turns
      // when a new subscriber opens (notably `agent_switched` during agent
      // rotation), so they must NOT unlock terminal `done` handling.
      const isTurnProofEvent = (event: Record<string, any>): boolean => {
        switch (event.type) {
          case "agent_thinking_started":
          case "text":
          case "stream_delta":
          case "thinking":
          case "tool_use":
          case "tool_result":
          case "result":
          case "decision_attempt":
          case "decision_event":
            return true;
          default:
            return false;
        }
      };

      const handleStreamEvent = (event: Record<string, any>) => {
        // BE v2 NIE-37 tab fan-out: every tab receives every event on its
        // SSE connection; FE filters at dispatch time. Broadcast events
        // (tab_id=null, e.g. artifact_created / error / done / aborted)
        // always render; tab-scoped events (message_added /
        // agent_thinking_started / agent_switched / streaming chunks) render
        // only when the event's tab_id matches the local one. Pre-v2 BE may
        // omit tab_id entirely — `shouldRenderForTab` treats missing as
        // broadcast so a stale BE doesn't silently drop turns.
        if (!shouldRenderForTab(event, tabId)) {
          addChatBreadcrumb("chat.sse", "sse.tab_mismatch_ignored", {
            session_id: sessionId,
            event_type: typeof event.type === "string" ? event.type : "<missing>",
            event_tab_id: event.tab_id ?? null,
            current_tab_id: tabId,
          });
          return;
        }
        if (typeof event.event_id === "string" && event.event_id.length > 0) {
          // Same-session replay can resend prior-turn events to a fresh
          // subscriber. Drop envelopes we've already handled across recent
          // turns so stale terminals/chips can't close a new turn early.
          if (seenEventIdsRef.current.has(event.event_id)) {
            addChatBreadcrumb("chat.sse", "sse.duplicate_event_id_ignored", {
              session_id: sessionId,
              event_id: event.event_id,
              event_type: typeof event.type === "string" ? event.type : "<missing>",
              trace_id: currentTraceId,
            });
            return;
          }
          seenEventIdsRef.current.add(event.event_id);
          seenEventOrderRef.current.push(event.event_id);
          if (seenEventOrderRef.current.length > MAX_SEEN_EVENT_IDS) {
            const oldest = seenEventOrderRef.current.shift();
            if (oldest) seenEventIdsRef.current.delete(oldest);
          }
        }
        // D1 — opportunistically harvest trace_id from any event shape BE
        // might emit it through (dedicated event, top-level field, or
        // metadata.trace_id). First wins; subsequent events keep the same id.
        if (!currentTraceId) {
          const id =
            (typeof event.trace_id === "string" && event.trace_id) ||
            (typeof event.metadata?.trace_id === "string" && event.metadata.trace_id) ||
            null;
          if (id) currentTraceId = id;
        }
        if (event.type === "text" || event.type === "stream_delta") {
          sawTextEvent = true;
        }
        // B5: gate `result` the same way `done`/`aborted` are gated below.
        // BE rebroadcasts the prior turn's terminal events to any new SSE
        // subscriber on the same session, so an unguarded `result` from the
        // prior turn would arm the 3 s doneFallbackTimer AND let the reducer
        // close the new turn's placeholder bubble (isStreaming=false + stale
        // resultMeta) before any real text for this turn arrives.
        //
        // Two stale signals — accept either. Both turns share the BE
        // session_id (rebroadcast carries it verbatim), so id mismatch only
        // catches the cross-session case. The far more common in-session
        // replay is detected via content: a rebroadcast `result` from a
        // turn that streamed via text_delta carries no `output` field, while
        // a legitimate result-only turn (BE's only path for emitting result
        // as the first event) DOES carry `output` with the full reply.
        if (event.type === "result" && !sawTurnEvent) {
          const eventSessionId = typeof event.session_id === "string" ? event.session_id : null;
          const expectedSessionId = agentTransportRef.current.sessionId;
          const sessionMismatch =
            !!(eventSessionId && expectedSessionId && eventSessionId !== expectedSessionId);
          const hasInlineOutput =
            typeof event.output === "string" && event.output.length > 0;
          if (sessionMismatch || !hasInlineOutput) {
            addChatBreadcrumb("chat.sse", "sse.stale_result_ignored", {
              session_id: sessionId,
              event_session_id: eventSessionId,
              expected_session_id: expectedSessionId,
              has_inline_output: hasInlineOutput,
              trace_id: currentTraceId,
            });
            return;
          }
        }
        if (event.type === "result") {
          sawResultEvent = true;
          addChatBreadcrumb("chat.sse", "sse.result", {
            session_id: sessionId,
            trace_id: currentTraceId,
            cost_usd: event.cost_usd,
            duration_ms: event.duration_ms,
            code: event.code,
          });
          // F-04: sidebar timestamp refresh moved out of the reducer (was
          // inside `case "result"` of setMessages). React 18 StrictMode
          // double-invokes reducer callbacks in dev and concurrent renders
          // may replay-then-discard them — both would fire this side-effect
          // twice. Hoisted here it runs exactly once per real `result` event.
          onTimestampUpdate?.(sessionId);
          if (!doneFallbackTimer) {
            doneFallbackTimer = setTimeout(() => {
              turnComplete = true;
              abortReasonRef.current = "completion";
              if (!controller.signal.aborted) controller.abort();
            }, 3000);
          }
        }
        if (event.type === "done" || (event.type === "error" && event.blocking !== false)) {
          if (!sawTurnEvent) {
            // Stale terminal from BE's prior-turn broadcast — ignore so the
            // POST for the new turn isn't aborted before BE processes it.
            sawStaleTerminalReplay = true;
            addChatBreadcrumb("chat.sse", `sse.stale_${event.type}_ignored`, {
              session_id: sessionId,
              trace_id: currentTraceId,
            });
            return;
          }
          turnComplete = true;
          abortReasonRef.current = "completion";
          lastTurnEndAtRef.current = Date.now();
          if (doneFallbackTimer) { clearTimeout(doneFallbackTimer); doneFallbackTimer = null; }
          addChatBreadcrumb("chat.sse", `sse.${event.type}`, {
            session_id: sessionId,
            trace_id: currentTraceId,
            cost_usd: event.cost_usd,
            duration_ms: event.duration_ms,
            code: event.code,
          });
        }

        // BE 2026-05 emits `connected` once the SSE subscription is bound
        // server-side. We already have onOpen from the transport for this
        // signal — `connected` is a redundant heartbeat the FE can ignore.
        if (event.type === "connected") return;

        // BE-side cancellation acknowledged (e.g. user hit Stop and the
        // /abort endpoint propagated). Treat as terminal so the outer
        // abort cleanup runs; no need to mutate the bubble — the local
        // controller.abort path already wrote the "Anh đã dừng" meta.
        // Same staleness guard as `done` — a replayed `aborted` from the
        // prior turn shouldn't kill a fresh subscriber's POST.
        if (event.type === "aborted") {
          if (!sawTurnEvent) {
            sawStaleTerminalReplay = true;
            addChatBreadcrumb("chat.sse", "sse.stale_aborted_ignored", {
              session_id: sessionId,
              trace_id: currentTraceId,
            });
            return;
          }
          turnComplete = true;
          abortReasonRef.current = "completion";
          return;
        }

        // Any non-handshake / non-terminal event proves BE is actively
        // processing THIS turn (vs. replaying prior-turn state into the new
        // subscriber). Use only strict proof events here: replayed
        // `agent_switched` can arrive before stale `done` and would otherwise
        // unlock an early close, recreating the 409 race on agent changes.
        if (isTurnProofEvent(event)) sawTurnEvent = true;

          // The legacy `preview` and `clarification_request` SSE dispatchers
          // were removed in the BE-v2 alignment commit. BE confirmed both
          // are v1-only: v2 routes previews through `artifact_created` (new
          // SSE event — handler TBD once FE wires the artifact fetch flow)
          // and clarifications through tool_result content (still wired via
          // `extractClarificationFromToolResult` in the tool_result branch
          // below). FE-side `decomposePreviewBundle` continues to synthesize
          // preview payloads from tool_result text in this branch.

          // Non-blocking BE error — when BE doesn't recognise the
          // requested agent it still falls back to Generalist on its
          // own side and emits {type:"error", code:"UNKNOWN_AGENT",
          // blocking:false, suggested_agent:"generalist"}. We surface a
          // sonner toast and reset the chip locally so the next turn
          // round-trips with `agent=generalist`. Stream continues —
          // do NOT fall through to the terminal `case "error"` branch
          // below (it would mark the bubble errored).
          if (
            event.type === "error" &&
            event.code === "UNKNOWN_AGENT" &&
            event.blocking === false
          ) {
            const msg =
              typeof event.message === "string" && event.message.length > 0
                ? event.message
                : "Agent không khả dụng — đã chuyển sang Generalist cho lượt này.";
            toast(msg);
            if (snapshot.activeAgentId !== "generalist") clearAgent();
            return;
          }

          // The legacy `presence` warm-up event is gone in BE v2; the
          // `agent_thinking_started` branch below handles the same
          // skeleton-rendering job.

          // NIE-37 B2 — once `metadata.streaming_v2: true` is on the
          // POST body, BE emits `agent_thinking_started` with a stage
          // label and ETA. We treat it like the legacy presence event
          // (flip the bubble into the thinking indicator) so the
          // operator sees a skeleton within ~200 ms of sending.
          if (event.type === "agent_thinking_started") {
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (!last || last.role !== "assistant") return prev;
              if (last.analysisStatus === "thinking") return prev;
              return [
                ...prev.slice(0, -1),
                { ...last, analysisStatus: "thinking" },
              ];
            });
            return;
          }

          // PRD-13 — enforcement chip events from Python BE _reasoning_wire.
          // Block: decision_attempt persisted, decision_event NOT.
          // Escalate: decision_event persisted with escalation_flag=true.
          // Both attach a badge slot to the in-flight assistant message; the
          // chat bubble renders the chip below the content.
          if (event.type === "decision_attempt" && event.status === "blocked") {
            const attempt = event as unknown as DecisionAttemptEvent;
            const slot: EnforcementBadgeSlot = {
              kind: "block",
              reason: attempt.reason,
              decisionType: attempt.decision_type,
              gateName: attempt.gate_name,
              attemptId: attempt.attempt_id,
            };
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (!last || last.role !== "assistant") return prev;
              return [
                ...prev.slice(0, -1),
                { ...last, enforcementBadge: slot, ...mergeCitations(last, event) },
              ];
            });
            return;
          }
          if (event.type === "decision_event" && event.escalation_flag === true) {
            const escalation = event as unknown as DecisionEventEscalationEvent;
            const slot: EnforcementBadgeSlot = {
              kind: "escalate",
              reason: escalation.escalation_reason,
              decisionType: escalation.decision_type,
              slaHours: escalation.sla_hours,
              eventId: escalation.event_id,
            };
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (!last || last.role !== "assistant") return prev;
              return [
                ...prev.slice(0, -1),
                { ...last, enforcementBadge: slot, ...mergeCitations(last, event) },
              ];
            });
            return;
          }

          // PRD-06 Phase 1: BE emits `message_added` with role=assistant +
          // metadata.queue_ref after tool_result of create_campaign_manage_queue.
          // Merge metadata into the current assistant message slot so the
          // thread renders the "Xem queue #N" deep link inline.
          if (event.type === "message_added" && event.role === "assistant") {
            const meta = event.metadata as ChatMessage["metadata"] | undefined;
            if (meta?.queue_ref) {
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (!last || last.role !== "assistant") return prev;
                return [
                  ...prev.slice(0, -1),
                  { ...last, metadata: { ...(last.metadata ?? {}), queue_ref: meta.queue_ref } },
                ];
              });
            }
            return;
          }

          // Track tool_use name keyed by id so we can inspect tool_result later.
          if (event.type === "tool_use" && typeof event.id === "string" && typeof event.name === "string") {
            toolNameById.set(event.id, event.name);
          }

          // BE workaround: decompose preview bundle returned by known preview tools
          // into the same sequence of CampaignManagePreviewEvent we would get from
          // proper SSE `type: preview` events.
          if (event.type === "tool_result" && typeof event.tool_use_id === "string") {
            const toolName = toolNameById.get(event.tool_use_id);
            if (toolName && isPreviewEmittingTool(toolName)) {
              const synthesized = decomposePreviewBundle(event.content);
              for (const pe of synthesized) {
                setActivePreviewId(pe.preview_id);
                onPreview?.(pe);
              }
              {
                const metaEvent = synthesized.find((e) => e.kind === "artifact_meta" && "campaign_code" in e);
                const campaignCode =
                  (metaEvent && "campaign_code" in metaEvent ? (metaEvent as { campaign_code?: string }).campaign_code : undefined) ??
                  extractCampaignCodeFromContent(event.content);
                const canonicalScope = extractCanonicalScopeFromToolResult(event.content);
                const resolvedScope = canonicalScope && resolveV2Scope ? resolveV2Scope(canonicalScope) : null;
                const deeplinkWorkspaceCode =
                  resolvedScope?.workspace_code
                  ?? canonicalScope?.workspace_code
                  ?? workspaceCode;
                const deeplinkAdAccountId =
                  resolvedScope?.ad_account_id
                  ?? canonicalScope?.ad_account_id
                  ?? adAccountId;
                if (campaignCode && deeplinkWorkspaceCode && deeplinkAdAccountId) {
                  const url =
                    `/fb/campaign-manage/?campaignCode=${campaignCode}` +
                    `&workspaceCode=${deeplinkWorkspaceCode}&adAccountId=${deeplinkAdAccountId}`;
                  setMessages((prev) => {
                    const last = prev[prev.length - 1];
                    if (!last || last.role !== "assistant") return prev;
                    return [...prev.slice(0, -1), { ...last, metadata: { ...(last.metadata ?? {}), campaign_manage_url: url } }];
                  });
                }
              }
            } else if (toolName === "mcp__campaign__chat_first_get_campaign") {
              const campaignCode = extractCampaignCodeFromContent(event.content);
              const canonicalScope = extractCanonicalScopeFromToolResult(event.content);
              const resolvedScope = canonicalScope && resolveV2Scope ? resolveV2Scope(canonicalScope) : null;
              const deeplinkWorkspaceCode =
                resolvedScope?.workspace_code
                ?? canonicalScope?.workspace_code
                ?? workspaceCode;
              const deeplinkAdAccountId =
                resolvedScope?.ad_account_id
                ?? canonicalScope?.ad_account_id
                ?? adAccountId;
              if (campaignCode && deeplinkWorkspaceCode && deeplinkAdAccountId) {
                const url =
                  `/fb/campaign-manage/?campaignCode=${campaignCode}` +
                  `&workspaceCode=${deeplinkWorkspaceCode}&adAccountId=${deeplinkAdAccountId}`;
                setMessages((prev) => {
                  const last = prev[prev.length - 1];
                  if (!last || last.role !== "assistant") return prev;
                  return [...prev.slice(0, -1), { ...last, metadata: { ...(last.metadata ?? {}), campaign_manage_url: url } }];
                });
              }
            } else if (onPreview && lastPreviewId) {
              // Confirm/publish tools return a flat result without preview_id,
              // so decomposePreviewBundle bails early and returns []. Instead,
              // extract queue_group_id directly (top-level or under queue_result
              // key) and synthesize the event using lastPreviewId as the bundle.
              for (const text of unwrapToolResultTextBlocks(event.content)) {
                let parsed: Record<string, unknown>;
                try { parsed = JSON.parse(text); } catch { continue; }
                const qr =
                  parsed.queue_result && typeof parsed.queue_result === "object"
                    ? (parsed.queue_result as Record<string, unknown>)
                    : parsed;
                const queueGroupId = typeof qr.queue_group_id === "number" ? qr.queue_group_id : null;
                if (queueGroupId !== null) {
                  const queueUrl = typeof qr.queue_url === "string" && qr.queue_url ? qr.queue_url : undefined;
                  const queueWorkspaceCode =
                    typeof qr.workspace_code === "string" && qr.workspace_code ? qr.workspace_code : undefined;
                  const queueAdAccountId =
                    typeof qr.ad_account_id === "string" && qr.ad_account_id ? qr.ad_account_id : undefined;
                  onPreview({
                    kind: "queue_result",
                    preview_id: lastPreviewId,
                    queue_group_id: queueGroupId,
                    ...(queueUrl ? { queue_url: queueUrl } : {}),
                    ...(queueWorkspaceCode ? { workspace_code: queueWorkspaceCode } : {}),
                    ...(queueAdAccountId ? { ad_account_id: queueAdAccountId } : {}),
                    stats: (qr.stats as Record<string, unknown>) ?? {},
                    approval_state: (qr.approval_state as string) ?? "auto",
                    data: qr.data as Record<string, unknown> | undefined,
                  });
                  break;
                }
              }
            }
            // BE workaround: mcp__campaign__raise_clarification and
            // mcp__campaign__suggest_composer_redirect return their widget
            // payloads inside tool_result text content instead of emitting
            // separate top-level SSE events. Hoist via the inner JSON `type`
            // tag — robust against BE renaming/formatting the tool name
            // (snake_case `suggest_composer_redirect`, prefixed
            // `mcp__campaign__suggest_composer_redirect`, and the current
            // title-case-with-spaces "Suggest composer redirect" all flow
            // through). The previous substring match on tool name silently
            // dropped every widget once BE switched to the pretty label.
            {
              const clarParsed = extractClarificationFromToolResult(event.content);
              if (clarParsed) {
                setClarificationRequest(clarParsed);
                trackMemoryClarification(clarParsed);
              }
              const composerParsed = extractComposerRedirectFromToolResult(event.content);
              if (composerParsed) setComposerRedirect(composerParsed);
            }
          }

          setMessages((prev) => reduceStreamEvent(prev, event as StreamEvent));
        if (turnComplete && !controller.signal.aborted) {
          controller.abort();
        }
      };

      // Build the SSE URL (no query — openSseStream appends `tab_id` itself).
      // Honor `stream_url` from POST /sessions response when present (BE may
      // route the stream off the /api/v2 prefix); fall back to the legacy
      // /api/v2/stream/sessions/{id} path otherwise.
      const defaultSseUrl = `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(turnSessionId)}`;
      const sseUrl = (() => {
        const fromBe = agentTransportRef.current.streamUrl;
        if (!fromBe || fromBe.length === 0) return defaultSseUrl;
        const streamSessionId = extractSessionIdFromStreamUrl(fromBe);
        if (streamSessionId && streamSessionId !== turnSessionId) {
          // Cached stream_url points at a different session than the active
          // transport session. Drop it so SSE and POST /messages stay aligned.
          agentTransportRef.current.streamUrl = null;
          addChatBreadcrumb("chat.sse", "sse.stream_url_session_mismatch_fallback", {
            session_id: sessionId,
            expected_stream_session_id: turnSessionId,
            stale_stream_session_id: streamSessionId,
          });
          return defaultSseUrl;
        }
        if (fromBe.startsWith("http")) {
          // F-05: an absolute stream_url from BE must match a trusted
          // origin. Otherwise a misconfigured BE / staging-prod cross-talk
          // / hypothetical compromise could redirect the SSE subscribe to
          // an attacker host and exfiltrate the bearer token attached
          // unconditionally in openSseStream.
          const allowedOrigins = new Set<string>();
          try { allowedOrigins.add(new URL(generateBaseAgentApiUrl()).origin); } catch { /* ignore */ }
          const trackingApi = process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API;
          if (trackingApi) {
            try { allowedOrigins.add(new URL(trackingApi).origin); } catch { /* ignore */ }
          }
          let candidateOrigin: string | null = null;
          try { candidateOrigin = new URL(fromBe).origin; } catch { /* ignore */ }
          if (candidateOrigin && allowedOrigins.has(candidateOrigin)) {
            return fromBe;
          }
          addChatBreadcrumb("chat.sse", "sse.stream_url_origin_rejected", {
            session_id: sessionId,
            rejected_origin: candidateOrigin ?? "<unparseable>",
            allowed_origins: Array.from(allowedOrigins),
          });
          return defaultSseUrl;
        }
        // Relative path — safe to prepend a trusted origin.
        const origin = process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";
        return `${origin}${fromBe}`;
      })();

      // Open the SSE channel FIRST, then fire POST /messages. The race
      // we're avoiding: a fast turn whose `result` event lands before the
      // subscriber is registered would be missed and the bubble would
      // hang. `subscribeOpened` resolves once the GET response is 200 OK
      // and we're reading the body — at that point BE has a subscriber
      // bound to (session_id, tab_id) and any subsequent push lands.
      //
      // Race fix (2026-05-16): some sessions replay stale terminal frames
      // (`connected` + old `done`) then close the socket before events for
      // the new POST arrive. `sawTurnEvent` still false in that case, so we
      // auto re-subscribe a few times instead of finalizing the turn early.
      const openSubscription = () => {
        let resolveSubscribeOpened!: () => void;
        let rejectSubscribeOpened!: (err: unknown) => void;
        const subscribeOpened = new Promise<void>((resolve, reject) => {
          resolveSubscribeOpened = resolve;
          rejectSubscribeOpened = reject;
        });
        const accessTokenForSse = getAuthToken();
        const subscribePromise = openSseStream(
          sseUrl,
          tabId,
          accessTokenForSse,
          {
            onOpen: () => {
              resetIdleTimeout();
              resolveSubscribeOpened();
            },
            onMessage: (frame) => {
              resetIdleTimeout();
              const jsonStr = frame.data.trim();
              if (!jsonStr) return;
              let parsed: unknown;
              try {
                parsed = JSON.parse(jsonStr);
              } catch (parseErr) {
                // B2 (text-loss fix): a malformed/truncated SSE frame previously
                // disappeared silently. Breadcrumb so a missing-text incident has
                // wire-level context next to the surrounding `chat.sse` trail.
                addChatBreadcrumb("chat.sse", "sse.parse_error", {
                  session_id: sessionId,
                  trace_id: currentTraceId,
                  raw_len: jsonStr.length,
                  preview: jsonStr.slice(0, 80),
                  error: parseErr instanceof Error ? parseErr.message : String(parseErr),
                });
                return;
              }
              // B3 (text-loss fix) hoisted from the reducer's `default:` branch
              // up to parse time. BE renaming or adding an event.type previously
              // fell through the entire dispatcher AND flipped `sawTurnEvent`
              // along the way (proof-of-work events do that on fall-through),
              // which could mask a stale terminal as real. Gate here instead.
              if (!parsed || typeof parsed !== "object") {
                addChatBreadcrumb("chat.sse", "sse.non_object_frame", {
                  session_id: sessionId,
                  trace_id: currentTraceId,
                  preview: jsonStr.slice(0, 80),
                });
                return;
              }
              const eventType = (parsed as { type?: unknown }).type;
              if (!isKnownStreamEventType(eventType)) {
                addChatBreadcrumb("chat.sse", "sse.unknown_event_type", {
                  session_id: sessionId,
                  trace_id: currentTraceId,
                  event_type: typeof eventType === "string" ? eventType : String(eventType ?? "<missing>"),
                  keys: Object.keys(parsed).slice(0, 8),
                });
                return;
              }
              handleStreamEvent(parsed as Record<string, any>);
            },
            onError: (err) => {
              addChatBreadcrumb("chat.sse", "sse.read_error", {
                raw: err instanceof Error ? err.message : String(err),
              });
            },
          },
          { signal: controller.signal },
        ).catch((err) => {
          // If the initial fetch fails, the subscribeOpened promise never
          // resolves — propagate the error so the awaiter unblocks and the
          // outer catch can map it into a user-visible bubble.
          rejectSubscribeOpened(err);
          throw err;
        });
        return { subscribeOpened, subscribePromise };
      };

      let subscription = openSubscription();

      // Block on the GET being live before sending the command. Bail
      // early if the signal aborts during open (user clicked Stop, or
      // session switched).
      await subscription.subscribeOpened;

      const executePostWithRetry = async (attempt: number = 1): Promise<Response> => {
        try {
          const res = await fetch(
            `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(turnSessionId)}/messages?agent=${snapshot.activeAgentId}`,
            {
              method: "POST",
              headers: { ...headers, "X-Client-Request-Id": clientRequestId },
              body: JSON.stringify({
                content: text,
                tab_id: tabId,
                metadata: { streaming_v2: true },
                model,
                thinking,
                plan,
                game_name: snapshot.gameSlug,
                campaign_ids: snapshot.campaignIds,
                metric_window: snapshot.metricWindow,
                ...contextField,
                ...(lastPreviewId ? { last_preview_id: lastPreviewId } : {}),
                ...(clarificationResponse ? { clarification_response: clarificationResponse } : {}),
              }),
              signal: controller.signal,
            }
          );

          if (res.status === 409 && attempt <= 3) {
            const backoffDelay = attempt === 1 ? 400 : attempt === 2 ? 900 : 1800;
            addChatBreadcrumb("chat.post_retry", "retry.409_conflict", {
              session_id: sessionId,
              agent_id: snapshot.activeAgentId,
              client_id: clientRequestId,
              attempt,
              next_delay_ms: backoffDelay,
            });
            await new Promise<void>((resolve, reject) => {
              const onAbort = () => {
                clearTimeout(timer);
                controller.signal.removeEventListener("abort", onAbort);
                reject(new DOMException("Aborted", "AbortError"));
              };
              const timer = setTimeout(() => {
                controller.signal.removeEventListener("abort", onAbort);
                resolve();
              }, backoffDelay);
              controller.signal.addEventListener("abort", onAbort);
            });
            return executePostWithRetry(attempt + 1);
          }

          return res;
        } catch (err) {
          throw err;
        }
      };

      const postPromise = executePostWithRetry(1);
      postPromise.then((postRes) => {
        if (!postRes.ok && !controller.signal.aborted) {
          // Surface the failure into the assistant bubble — without this the
          // user sees a stuck empty bubble when BE rejects the command.
          const mapped = mapNetworkError(new Error(`HTTP (${postRes.status})`));
          postErrorMetaRef.current = {
            ...mapped,
            code: mapped.code === "unknown_error" ? "post_messages_failed" : mapped.code,
          };
          abortReasonRef.current = "post_error";
          reportChatMessage("chat.post_failed", "warning", {
            phase: "post_messages",
            sessionId,
            agentId: snapshot.activeAgentId,
            clientRequestId,
            status: postRes.status,
          });
          controller.abort();
        }
      }).catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        const mapped = mapNetworkError(err);
        postErrorMetaRef.current = {
          ...mapped,
          code: mapped.code === "unknown_error" ? "post_messages_failed" : mapped.code,
        };
        abortReasonRef.current = "post_error";
        reportChatError(err, {
          phase: "post_messages",
          sessionId,
          agentId: snapshot.activeAgentId,
          clientRequestId,
        });
        if (!controller.signal.aborted) controller.abort();
      });

      for (;;) {
        await subscription.subscribePromise;
        if (controller.signal.aborted || turnComplete) break;

        // Case A: Stream closed early prior to seeing proof events (stale terminal replay).
        if (!sawTurnEvent) {
          if (!sawStaleTerminalReplay) break;
          if (earlyStreamCloseReconnects >= MAX_EARLY_STREAM_CLOSE_RECONNECTS) {
            addChatBreadcrumb("chat.sse", "sse.early_close_reconnect_exhausted", {
              session_id: sessionId,
              trace_id: currentTraceId,
              reconnect_attempts: earlyStreamCloseReconnects,
            });
            break;
          }
          earlyStreamCloseReconnects += 1;
          addChatBreadcrumb("chat.sse", "sse.early_close_reconnect", {
            session_id: sessionId,
            trace_id: currentTraceId,
            reconnect_attempt: earlyStreamCloseReconnects,
          });
          subscription = openSubscription();
          await subscription.subscribeOpened;
          continue;
        }

        // Case B: Stream closed prematurely mid-turn after seeing proof events but before completion.
        if (sawResultEvent || sawTextEvent) break;
        if (prematureCloseReconnects >= MAX_PREMATURE_CLOSE_RECONNECTS) {
          addChatBreadcrumb("chat.sse", "sse.premature_close_reconnect_exhausted", {
            session_id: sessionId,
            trace_id: currentTraceId,
            reconnect_attempts: prematureCloseReconnects,
          });
          break;
        }
        prematureCloseReconnects += 1;
        addChatBreadcrumb("chat.sse", "sse.premature_close_reconnect", {
          session_id: sessionId,
          trace_id: currentTraceId,
          reconnect_attempt: prematureCloseReconnects,
        });
        subscription = openSubscription();
        await subscription.subscribeOpened;
      }
    } catch (err: unknown) {
      const isAbort =
        (err instanceof Error && err.name === "AbortError") ||
        (typeof err === "object" &&
          err !== null &&
          "name" in err &&
          (err as { name?: unknown }).name === "AbortError");
      // D3 — surface unexpected failures to Sentry. Skip pure user-aborts
      // and aborts we trigger intentionally to unwind the stream reader.
      const shouldReport =
        !isAbort ||
        (abortReasonRef.current !== "user" &&
          abortReasonRef.current !== "post_error" &&
          abortReasonRef.current !== "completion" &&
          abortReasonRef.current !== "discarded");
      if (shouldReport) {
        reportChatError(err, {
          phase: "send_message",
          sessionId,
          agentId: snapshot.activeAgentId,
          clientRequestId,
          traceId: currentTraceId,
        });
      }
      const errorMeta: ChatMessage["errorMeta"] | null = (() => {
        // 1. Inner code attached __chatErrorMeta (session register, SSE retry exhausted).
        const tagged = err instanceof Error
          ? (err as Error & { __chatErrorMeta?: ChatMessage["errorMeta"] }).__chatErrorMeta
          : undefined;
        if (tagged) return tagged;
        // 2. Abort caused by POST /messages failure — surface the captured POST error.
        if (isAbort && abortReasonRef.current === "post_error" && postErrorMetaRef.current) {
          return postErrorMetaRef.current;
        }
        // 3. User-initiated abort — show a friendly stop notice with retry CTA.
        if (isAbort && abortReasonRef.current === "user") {
          return { code: "user_abort", retryable: true, message: "Anh đã dừng lượt này." } as ChatMessage["errorMeta"];
        }
        // 4. Happy-path abort (result event) — no error to show.
        if (isAbort && abortReasonRef.current === "completion") return null;
        // 5. Anything else → map as best-effort.
        if (isAbort) return null;
        return mapNetworkError(err);
      })();

      // Preserve any partial content that already streamed instead of
      // blowing away the bubble. The error card renders below the existing
      // markdown so the operator keeps context.
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.role !== "assistant") {
          if (errorMeta) {
            return [...prev, { role: "assistant", content: "", errorMeta, isStreaming: false }];
          }
          return prev;
        }
        const next: ChatMessage = {
          ...last,
          isStreaming: false,
          ...(errorMeta ? { errorMeta } : {}),
        };
        return [...prev.slice(0, -1), next];
      });
    } finally {
      clearTurnTimers();
      if (doneFallbackTimer) clearTimeout(doneFallbackTimer);
      // Guarantee the in-flight bubble is never left in isStreaming=true when
      // the turn ends. The `result` event handler already sets isStreaming=false
      // for the happy path, but when the SSE stream closes without a `result`
      // frame (network blip, server close, idle timeout) the hand-rolled reader
      // returns normally — the catch block is skipped — so this is the only
      // place that can clear the flag.
      //
      // B7: also surface an "empty response" fallback when the stream closed
      // cleanly without any real content AND no errorMeta got attached. The
      // observed BE failure mode that triggers this: a new subscriber receives
      // the prior turn's stale `done` (correctly gated by sawTurnEvent), then
      // BE closes the stream without pushing any events for the new POST.
      // Without this fallback the user is stuck with a permanently blank
      // bubble + no retry CTA + no spinner.
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.role !== "assistant" || !last.isStreaming) return prev;
        const isEmpty = !last.content && !last.errorMeta;
        const next: ChatMessage = {
          ...last,
          isStreaming: false,
          ...(isEmpty
            ? {
                errorMeta: {
                  code: "empty_response",
                  retryable: true,
                  message: "Không có phản hồi từ máy chủ — anh thử lại nhé.",
                },
              }
            : {}),
        };
        return [...prev.slice(0, -1), next];
      });
      setIsStreaming(false);
      inFlightRef.current = false;
      abortRef.current = null;
      // Don't reset abortReasonRef here — outer code may inspect it post-finally
      // (currently no one does, but keep it as the post-mortem signal).
    }
  }, [isStreaming, messages, sessionId, onTitleUpdate, onTimestampUpdate, adAccountId, onPreview, workspaceCode, workspaceContext, recentAssets, setActivePreviewId, setClarificationRequest, setComposerRedirect, agentScope, model, thinking, plan, ensureAgentSession]);

  // Refresh the stable sendMessage ref the clarification queue uses
  // (declared at the top of the hook). Layout effect so the binding is
  // current before the queue's drain effect can fire.
  useLayoutEffect(() => {
    sendMessageRef.current = sendMessage as typeof sendMessageRef.current;
  }, [sendMessage]);

  const sendConfirmMessage = useCallback(
    (previewId: string) => sendMessage(CONFIRM_PUBLISH_MESSAGE, { lastPreviewId: previewId }),
    [sendMessage],
  );

  const sendClarificationResponse = useCallback(
    (
      requestId: string,
      label: string,
      value: ClarificationResponseValue,
    ) => {
      // Capture resolved answers into the context's clarification store so
      // IntentReceipt can reflect user picks BEFORE the agent's next tool
      // call surfaces the same fields. See derive-intent-fields.ts and
      // ChatPreviewPane for how the rows get merged with the tool trail.
      const req = clarificationRequest;
      const captured: ClarificationAnswer[] = [];
      if (value.kind === "batch" && req?.questions?.length) {
        for (const answer of value.answers) {
          const sub = req.questions.find((q) => q.question_id === answer.question_id);
          const subLabel = summaryLabel(answer.value, sub?.options ?? []);
          captured.push({
            question_id: answer.question_id,
            label: subLabel,
            value: answer.value,
          });
        }
      } else if (value.kind !== "batch" && req) {
        // Single-question clarifications have no explicit question_id; fall
        // back to options_source (which already matches our receipt labels)
        // or widget kind so asset_picker → "creative" / number_suggest →
        // "budget". Unknown singles still get stored under request_id but
        // won't map to a receipt row — harmless.
        const syntheticId =
          (typeof req.options_source === "string" && req.options_source) ||
          (req.widget === "asset_picker" ? "creative" : null) ||
          (req.widget === "number_suggest" ? "budget" : null) ||
          req.request_id;
        captured.push({ question_id: syntheticId, label, value });
      }
      if (captured.length > 0) recordClarificationAnswers(captured);

      // PRD-09 §10 — drain pending memory clarification + attach a
      // MemoryRecall entry to the latest assistant message so the
      // AgentContextCard chip aggregates per-session usage. Only V2 ever
      // populates the pending map, so V1 is a no-op here by construction.
      if (value.kind === "memory") {
        const pending = memoryClarificationPendingRef.current.get(requestId);
        if (pending) {
          memoryClarificationPendingRef.current.delete(requestId);
          const recall: MemoryRecall = {
            request_id: requestId,
            field_label: pending.field_label,
            field_key: pending.field_key,
            default_value: pending.default_value,
            final_value: value.final_value,
            action: value.action,
            default_source_ref: pending.default_source_ref,
          };
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (!last || last.role !== "assistant") return prev;
            return [
              ...prev.slice(0, -1),
              { ...last, memoryRecalls: [...(last.memoryRecalls ?? []), recall] },
            ];
          });
        }
      }

      const body = value.kind === "batch"
        ? {
            request_id: requestId,
            values: value.answers,
          }
        : {
            request_id: requestId,
            value,
            // Legacy hint for BE that still expects `choice: "<id>"` on single-choice picks.
            ...(value.kind === "choice" && value.choice_ids.length === 1
              ? { choice: value.choice_ids[0] }
              : {}),
          };
      if (isStreaming) {
        return sendMessage(label, { clarificationResponse: body });
      }
      clarificationQueue.scheduleSend({ text: label, clarificationResponse: body });
      return undefined;
    },
    [sendMessage, clarificationRequest, recordClarificationAnswers, isStreaming, clarificationQueue],
  );

  const appendMessages = useCallback((msgs: ChatMessage[]) => {
    if (msgs.length === 0) return;
    setMessages((prev) => [...prev, ...msgs]);
  }, []);

  const getActiveAgentSessionId = useCallback(
    () => agentTransportRef.current.sessionId ?? sessionId,
    [sessionId],
  );

  const abort = useCallback(() => {
    if (!abortRef.current) return;
    abortReasonRef.current = "user";
    abortRef.current.abort();
  }, []);

  return {
    messages,
    isStreaming,
    sendMessage,
    sendConfirmMessage,
    sendClarificationResponse,
    clearSession,
    abort,
    appendMessages,
    getActiveAgentSessionId,
    ensureAgentSession,
  };
}
