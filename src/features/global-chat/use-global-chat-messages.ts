"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getListAssetsApi } from "@/lib/api";
import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import type { ChatMessage, EnforcementBadgeSlot, SubAgent } from "./chat-types";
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
// Exponential backoff for clarification responses that race the previous
// turn's finalizer (BE is_active=True → 409). 400ms covered most cases but
// occasional slow finalizers still leaked through; the multi-step delay
// gives BE up to ~3s total to clear is_active before we re-attempt.
const CLARIFICATION_RESPONSE_BACKOFF_MS = [400, 900, 1800];

function extractSseText(raw: unknown): string | null {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) {
    const chunks: string[] = [];
    for (const item of raw) {
      if (typeof item === "string") {
        chunks.push(item);
        continue;
      }
      if (!item || typeof item !== "object") continue;
      const block = item as Record<string, unknown>;
      if (typeof block.text === "string") chunks.push(block.text);
      else if (typeof block.content === "string") chunks.push(block.content);
      else if (typeof block.message === "string") chunks.push(block.message);
    }
    const merged = chunks.join("");
    return merged.length > 0 ? merged : null;
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const value = firstNonBlank(
      typeof obj.text === "string" ? obj.text : null,
      typeof obj.content === "string" ? obj.content : null,
      typeof obj.message === "string" ? obj.message : null,
      typeof obj.output === "string" ? obj.output : null,
    );
    return value ?? null;
  }
  return null;
}

function normalizeAssistantText(raw: string): string {
  const trimmed = raw.trim();
  const wrappedByQuotes = trimmed.startsWith("\"") && trimmed.endsWith("\"");
  const hasEscapedNewlines = trimmed.includes("\\n");
  const looksLikeMarkdown = trimmed.includes("**") || trimmed.includes("|---") || trimmed.includes("---");

  let normalized = raw;
  if (wrappedByQuotes && (hasEscapedNewlines || looksLikeMarkdown)) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "string") normalized = parsed;
    } catch {
      // Keep the original text when it's not a JSON string literal.
    }
  }
  if (!normalized.includes("\n") && normalized.includes("\\n")) {
    normalized = normalized.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
  }
  return normalized;
}

type PendingClarificationResponse = {
  text: string;
  clarificationResponse: {
    request_id: string;
    value?: ClarificationResponseValue;
    values?: Array<{ question_id: string; value: ClarificationResponseValue }>;
    choice?: string;
  };
};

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

function trimMessages(messages: ChatMessage[]): ChatMessage[] {
  if (messages.length <= MAX_MESSAGES) return messages;
  return messages.slice(messages.length - MAX_MESSAGES);
}

/**
 * BE workaround: tools like `mcp__campaign__chat_first_edit_campaign` return a
 * full preview bundle in their tool_result text content but the stream does NOT
 * re-emit that as individual `type: preview` events. This reader reconstructs
 * the preview events a proper BE emitter would produce, so the preview pane
 * renders immediately without waiting for BE to ship the event bridge.
 */
function extractCampaignCodeFromContent(content: unknown): string | undefined {
  for (const text of unwrapToolResultTextBlocks(content)) {
    let obj: Record<string, unknown>;
    try { obj = JSON.parse(text); } catch { continue; }
    if (typeof obj.campaign_code === "string" && obj.campaign_code) return obj.campaign_code;
    const ref = obj.campaign_ref as Record<string, unknown> | undefined;
    if (typeof ref?.campaign_code === "string" && ref.campaign_code) return ref.campaign_code as string;
    const camp = obj.campaign as Record<string, unknown> | undefined;
    if (typeof camp?.campaign_code === "string" && camp.campaign_code) return camp.campaign_code as string;
  }
  return undefined;
}

export function decomposePreviewBundle(resultContent: unknown): CampaignManagePreviewEvent[] {
  for (const text of unwrapToolResultTextBlocks(resultContent)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }
    const rawUiAction = parsed.ui_action ?? (parsed.data as Record<string, unknown> | undefined)?.ui_action;
    const uiAction =
      rawUiAction && typeof rawUiAction === "object"
        ? rawUiAction as Record<string, unknown>
        : undefined;
    const uiActionSource =
      uiAction?.source && typeof uiAction.source === "object"
        ? uiAction.source as Record<string, unknown>
        : undefined;
    const uiActionSourceAdsetId =
      typeof uiActionSource?.source_adset_id === "string"
        ? uiActionSource.source_adset_id
        : typeof uiActionSource?.adset_id === "string"
          ? uiActionSource.adset_id
          : "unknown";
    const previewId =
      typeof parsed.preview_id === "string"
        ? parsed.preview_id
        : uiAction?.type === "open_duplicate_adset_wizard"
          ? `ui_action:${uiAction.type}:${uiActionSourceAdsetId}`
          : null;
    if (!previewId) continue;

    const events: CampaignManagePreviewEvent[] = [];
    const rs = parsed.risk_summary as Record<string, unknown> | undefined;
    if (rs && typeof rs === "object") {
      events.push({ kind: "risk_summary", ...(rs as Omit<CampaignManagePreviewEvent & { kind: "risk_summary" }, "kind">) });
    }
    const cd = parsed.campaign_diff as { preview_id?: string; data?: unknown } | undefined;
    if (cd?.data) {
      events.push({ kind: "campaign_diff", preview_id: cd.preview_id ?? previewId, data: cd.data } as CampaignManagePreviewEvent);
    }
    const ep = parsed.execution_plan as { preview_id?: string; data?: unknown } | undefined;
    if (ep?.data) {
      events.push({ kind: "execution_plan", preview_id: ep.preview_id ?? previewId, data: ep.data } as CampaignManagePreviewEvent);
    }
    const qr = parsed.queue_result as Record<string, unknown> | undefined;
    if (qr && typeof qr === "object" && typeof qr.queue_group_id === "number") {
      events.push({
        kind: "queue_result",
        preview_id: (qr.preview_id as string) ?? previewId,
        queue_group_id: qr.queue_group_id as number,
        stats: (qr.stats as Record<string, unknown>) ?? {},
        approval_state: (qr.approval_state as string) ?? "auto",
        data: qr.data as Record<string, unknown> | undefined,
      });
    }
    // List preview (chat_first_list_campaigns) — synthesize one list_preview
    // event carrying the row payload. artifact_meta path below also fires for
    // the kind/intent fields. Detection is fault-tolerant: trust artifact_kind
    // when present, else fall back to the rows + total_count shape.
    const looksLikeList =
      parsed.artifact_kind === "list_preview" ||
      (Array.isArray(parsed.rows) && typeof parsed.total_count === "number");
    if (looksLikeList) {
      const rows = Array.isArray(parsed.rows) ? parsed.rows : [];
      const total = typeof parsed.total_count === "number" ? parsed.total_count : rows.length;
      // Trust BE has_more when present; otherwise compute from offset + rows
      // vs total. Backward-compatible with pre-pagination BE responses.
      const filters = parsed.filters_applied as { offset?: unknown } | undefined;
      const offsetVal = typeof filters?.offset === "number" ? filters.offset : 0;
      const hasMore = typeof parsed.has_more === "boolean"
        ? parsed.has_more
        : offsetVal + rows.length < total;
      events.push({
        kind: "list_preview",
        preview_id: previewId,
        rows,
        total_count: total,
        truncated: parsed.truncated === true,
        has_more: hasMore,
        ...(parsed.filters_applied !== undefined
          ? { filters_applied: parsed.filters_applied as Record<string, unknown> }
          : {}),
      } as CampaignManagePreviewEvent);
    }
    // PRD-03 v2.4 metadata — gates the receipt-style preview pane. BE emits
    // these alongside the legacy fields; without synthesizing the event the
    // FE falls back to V1 and EditableFieldsGroups/intent/preview_state
    // never render.
    const campaignRef = parsed.campaign_ref as Record<string, unknown> | undefined;
    const campaignPlatformId =
      typeof parsed.campaign_platform_id === "string" && parsed.campaign_platform_id
        ? parsed.campaign_platform_id
        : typeof campaignRef?.campaign_platform_id === "string"
          ? campaignRef.campaign_platform_id as string
          : undefined;
    const campaignCode =
      typeof parsed.campaign_code === "string" && parsed.campaign_code
        ? parsed.campaign_code
        : typeof campaignRef?.campaign_code === "string"
          ? campaignRef.campaign_code as string
          : undefined;
    const hasV2Meta =
      parsed.editable_fields !== undefined ||
      parsed.agent_intent !== undefined ||
      parsed.artifact_kind !== undefined ||
      parsed.preview_state !== undefined ||
      parsed.revision !== undefined ||
      parsed.parent_preview_id !== undefined ||
      uiAction !== undefined ||
      campaignPlatformId !== undefined ||
      campaignCode !== undefined;
    if (hasV2Meta) {
      type MetaEvent = Extract<CampaignManagePreviewEvent, { kind: "artifact_meta" }>;
      const meta: MetaEvent = {
        kind: "artifact_meta",
        preview_id: previewId,
        ...(parsed.artifact_kind !== undefined ? { artifact_kind: parsed.artifact_kind as MetaEvent["artifact_kind"] } : {}),
        ...(parsed.preview_state !== undefined ? { preview_state: parsed.preview_state as MetaEvent["preview_state"] } : {}),
        ...(typeof parsed.revision === "number" ? { revision: parsed.revision } : {}),
        ...(parsed.parent_preview_id !== undefined ? { parent_preview_id: parsed.parent_preview_id as string | null } : {}),
        ...(parsed.agent_intent !== undefined ? { agent_intent: parsed.agent_intent as MetaEvent["agent_intent"] } : {}),
        ...(parsed.editable_fields !== undefined ? { editable_fields: parsed.editable_fields as MetaEvent["editable_fields"] } : {}),
        ...(uiAction !== undefined ? { ui_action: uiAction as MetaEvent["ui_action"] } : {}),
        ...(campaignPlatformId !== undefined ? { campaign_platform_id: campaignPlatformId } : {}),
        ...(campaignCode !== undefined ? { campaign_code: campaignCode } : {}),
      };
      events.push(meta);
    }
    if (events.length > 0) return events;
  }
  return [];
}

/**
 * Yield every JSON-string candidate inside a tool_result `content` payload.
 *
 * V2 BE contract (agent_sdk_v2/agents/message_handler.py:24-30 +
 * routers/chat_stream.py:602-614) **specifies** `event.content` as the inner
 * JSON string (Claude Code CLI is expected to flatten the MCP
 * `[{type:"text",text}]` envelope before SDK emits). However, the local dev
 * CLI does NOT flatten — observed wire shape is the full Anthropic envelope
 * as a JSON-encoded string:
 *   `'{"content":[{"type":"text","text":"<inner JSON>"}]}'`
 * Confirmed 2026-05-14 via SSE capture for suggest_composer_redirect.
 *
 * The recursion handles all three shapes so FE keeps working regardless of
 * which CLI version emits:
 *   1. inner JSON string (BE-spec / flattened)            → single push
 *   2. envelope string with nested {content:[...]}        → recurse in
 *   3. list[dict] of `{type:"text",text}` blocks           → SDK multi-block
 */
function unwrapToolResultTextBlocks(resultContent: unknown): string[] {
  const out: string[] = [];
  const visit = (v: unknown, depth: number) => {
    if (depth > 4) return;
    if (typeof v === "string") {
      out.push(v);
      try {
        const obj = JSON.parse(v);
        if (obj && typeof obj === "object" && !Array.isArray(obj) && Array.isArray((obj as { content?: unknown }).content)) {
          for (const inner of (obj as { content: unknown[] }).content) visit(inner, depth + 1);
        }
      } catch { /* not JSON, ignore */ }
      return;
    }
    if (Array.isArray(v)) {
      for (const item of v) visit(item, depth + 1);
      return;
    }
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.text === "string") visit(o.text, depth + 1);
      if (Array.isArray(o.content)) for (const item of o.content) visit(item, depth + 1);
    }
  };
  visit(resultContent, 0);
  return out;
}

/**
 * BE's `mcp__campaign__raise_clarification` tool returns the clarification
 * request shape INSIDE tool_result text content rather than as a top-level
 * `clarification_request` SSE event. Extract the embedded payload so the
 * dispatcher can render a widget. Tolerant of the event arriving via either
 * channel — this helper only fires when the tool-call path is used.
 *
 * Inner shape (flat, BE-emitted): `{ type: "clarification_request", request_id, question, widget, options?, ... }`
 * Outer shape we return to setClarificationRequest: the same fields minus `type`.
 */
function extractClarificationFromToolResult(resultContent: unknown): ClarificationRequest | null {
  for (const text of unwrapToolResultTextBlocks(resultContent)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }
    if (parsed.type !== "clarification_request") continue;
    if (typeof parsed.request_id !== "string" || typeof parsed.question !== "string") continue;
    // Strip the inner `type` tag; the rest maps 1:1 onto ClarificationRequest.
    const { type: _t, ...rest } = parsed;
    return rest as unknown as ClarificationRequest;
  }
  return null;
}

/**
 * BE's `mcp__campaign__suggest_composer_redirect` tool returns a CTA payload
 * inside tool_result text content. Same envelope pattern as
 * extractClarificationFromToolResult — JSON-parse the text block, validate
 * `type === "composer_redirect"`, return the inner `data` field.
 */
export function extractComposerRedirectFromToolResult(resultContent: unknown): ComposerRedirect | null {
  for (const text of unwrapToolResultTextBlocks(resultContent)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }
    if (parsed.type !== "composer_redirect") continue;
    const data = parsed.data as Record<string, unknown> | undefined;
    if (!data || typeof data.reason !== "string" || typeof data.intent_summary !== "string") continue;
    const prefilled = (data.prefilled ?? {}) as ComposerRedirect["prefilled"];
    // BE Sprint 6 W2 emits redirects with inconsistent mode/campaign_ref
    // shapes — sometimes the `mode` field is missing, sometimes it's set to
    // "CREATE" even when the agent attached a full campaign snapshot. Trust
    // the structural signal: if `prefilled.current_state` carries campaign
    // data, the user is editing an existing campaign regardless of what
    // `data.mode` says. Same logic for campaign_ref — accept top-level OR
    // fall back to fields nested inside current_state.
    const cs = (prefilled.current_state ?? null) as Record<string, unknown> | null;
    const csCampaign =
      cs && typeof cs.campaign === "object" && cs.campaign !== null
        ? (cs.campaign as Record<string, unknown>)
        : null;
    const hasCampaignSnapshot =
      !!csCampaign ||
      (!!cs &&
        (typeof cs.campaign_name === "string" ||
          typeof cs.campaign_id === "string" ||
          typeof cs.campaign_platform_id === "string"));
    const explicitMode = data.mode === "EDIT" || data.mode === "CREATE" ? data.mode : null;
    const mode: "CREATE" | "EDIT" = hasCampaignSnapshot ? "EDIT" : explicitMode ?? "CREATE";

    if (mode === "EDIT") {
      const topRef = data.campaign_ref as { campaign_code?: unknown; campaign_platform_id?: unknown } | undefined;
      const csCode = csCampaign?.campaign_code ?? cs?.campaign_code;
      const csPlatformId = csCampaign?.campaign_platform_id ?? cs?.campaign_platform_id ?? csCampaign?.campaign_id ?? cs?.campaign_id;
      const code = typeof topRef?.campaign_code === "string" && topRef.campaign_code
        ? topRef.campaign_code
        : typeof csCode === "string" ? csCode : "";
      const platformId = typeof topRef?.campaign_platform_id === "string" && topRef.campaign_platform_id
        ? topRef.campaign_platform_id
        : typeof csPlatformId === "string" ? csPlatformId : "";
      if (!platformId) continue;
      if (!prefilled.current_state) continue;
      return {
        reason: data.reason,
        intent_summary: data.intent_summary,
        mode,
        campaign_ref: { campaign_code: code, campaign_platform_id: platformId },
        prefilled,
      };
    }
    return {
      reason: data.reason,
      intent_summary: data.intent_summary,
      mode,
      prefilled,
    };
  }
  return null;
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
  // Optional externally-owned BE session id so the composer flow (which
  // POSTs /sessions + /preview/create) and the chat flow can share one
  // agent session — without this, agent.chat starts a fresh session and
  // can't see the composer's artifact. When omitted, the hook manages its
  // own internal ref as before.
  externalAgentSessionIdRef?: React.MutableRefObject<string | null>;
}

export function useGlobalChatMessages({
  sessionId,
  userKey,
  onTitleUpdate,
  onTimestampUpdate,
  onPreview,
  externalAgentSessionIdRef,
}: UseGlobalChatMessagesOptions) {
  const { keys } = useKeys();
  const {
    selectedWorkspaceCode: selectedWorkspaceCode,
    selectedAdAccountId: selectedAdAccountId,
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
  const abortReasonRef = useRef<"user" | "post_error" | "completion" | "fatal" | null>(null);
  const postErrorMetaRef = useRef<ChatMessage["errorMeta"] | null>(null);
  const internalAgentSessionRef = useRef<string | null>(null);
  const agentSessionRef = externalAgentSessionIdRef ?? internalAgentSessionRef;
  // BE 2026-05 contract change: POST /sessions returns `stream_url` pointing
  // at /api/v1/stream/sessions/{id} while the rest of the chat API stays on
  // /api/v2. Capture the path here and use it for the SSE subscribe; fall
  // back to the hardcoded /api/v2/stream/... path so older BE keeps working.
  const streamUrlRef = useRef<string | null>(null);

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

  // Holds a clarification response the user submitted while the agent's
  // turn was still running (is_active=True → 409 on concurrent POST).
  // Drained by a useEffect that fires once isStreaming flips to false.
  const pendingClarificationRef = useRef<PendingClarificationResponse | null>(null);
  const pendingClarificationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Skip the persist effect on the commit that just switched sessions.
  // Without this, the persist effect reads the PREVIOUS session's messages
  // state (setMessages scheduled by the load effect hasn't committed yet)
  // and writes them under the NEW sessionId's localStorage key, poisoning
  // the empty draft with the old session's history.
  const justSwitchedRef = useRef(false);

  // useLayoutEffect (not useEffect) so the messages flip commits before the
  // browser paints. Otherwise "New Chat" renders one frame with the new
  // sessionId but the previous session's messages still in state, and
  // ChatPreviewPane's IntentReceipt picks up the stale tools[] for an
  // instant flash of the old chat's receipt before resetting.
  useLayoutEffect(() => {
    setMessages(loadGlobalSessionMessages(userKey, sessionId));
    justSwitchedRef.current = true;
    agentSessionRef.current = null;
    streamUrlRef.current = null;
  }, [sessionId, userKey]);

  // BE history fallback. Inbox sessions land on this device with empty
  // localStorage because BE created them via a schedule run, not this
  // browser. When local is empty AND user is authenticated, fetch
  // GET /api/v2/sessions/{id}/messages and seed state. Functional
  // setMessages guards the race against the user typing their first
  // message during the fetch — if state is non-empty when the response
  // arrives, we keep the user's draft and discard the BE payload.
  useEffect(() => {
    if (loadGlobalSessionMessages(userKey, sessionId).length > 0) return;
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
          if (current.length > 0) return current;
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
        pendingClarificationRef.current = { text, clarificationResponse };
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

    const userMsg: ChatMessage = { role: "user", content: text };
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
      if (!agentSessionRef.current) {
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
                ...(workspaceCode ? { workspace_code: workspaceCode } : {}),
                ...(adAccountId ? { ad_account_id: adAccountId } : {}),
              }),
              signal: controller.signal,
            },
          );
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") throw err;
          // Map browser-native network errors (Failed to fetch / Load failed /
          // NetworkError) into Vietnamese before the outer catch surfaces them.
          const mapped = mapNetworkError(err);
          throw Object.assign(new Error(mapped.message), {
            __chatErrorMeta: { ...mapped, code: "session_register_failed" } satisfies ChatMessage["errorMeta"],
          });
        }
        if (regRes.ok) {
          try {
            const reg = await regRes.json();
            const beId =
              (typeof reg?.session_id === "string" && reg.session_id) ||
              (typeof reg?.id === "string" && reg.id) ||
              sessionId;
            agentSessionRef.current = beId;
            // BE 2026-05 emits `stream_url` (e.g. /api/v1/stream/sessions/{id})
            // when the SSE channel has moved off the /api/v2 prefix. Capture
            // it so the GET subscribe below hits the right endpoint instead
            // of the stale hardcoded /api/v2/stream/... path.
            if (typeof reg?.stream_url === "string" && reg.stream_url.length > 0) {
              streamUrlRef.current = reg.stream_url;
            }
          } catch {
            agentSessionRef.current = sessionId;
          }
        } else {
          // 4xx surfaces directly (won't retry). Map to readable Vietnamese
          // via the same status-based helper.
          const mapped = mapNetworkError(new Error(`HTTP (${regRes.status})`));
          throw Object.assign(new Error(mapped.message), {
            __chatErrorMeta: { ...mapped, code: "session_register_failed" } satisfies ChatMessage["errorMeta"],
          });
        }
      }
      const turnSessionId = agentSessionRef.current ?? sessionId;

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

      const handleStreamEvent = (event: Record<string, any>) => {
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
        if (event.type === "result") {
          addChatBreadcrumb("chat.sse", "sse.result", {
            session_id: sessionId,
            trace_id: currentTraceId,
            cost_usd: event.cost_usd,
            duration_ms: event.duration_ms,
            code: event.code,
          });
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
        // subscriber). Flip the gate so subsequent `done`/blocking-error
        // events are honored.
        sawTurnEvent = true;

          if (event.type === "preview" && event.preview?.kind) {
            const previewEvent = event.preview as CampaignManagePreviewEvent;
            setActivePreviewId(previewEvent.preview_id);
            onPreview?.(previewEvent);
            return;
          }

          if (event.type === "preview" && event.preview?.ui_action) {
            const preview = event.preview as Record<string, unknown>;
            const uiAction = preview.ui_action as Record<string, unknown>;
            const source = uiAction.source as Record<string, unknown> | undefined;
            const sourceAdsetId =
              typeof source?.source_adset_id === "string"
                ? source.source_adset_id
                : typeof source?.adset_id === "string"
                  ? source.adset_id
                  : "unknown";
            const previewId =
              typeof preview.preview_id === "string"
                ? preview.preview_id
                : `ui_action:${String(uiAction.type ?? "unknown")}:${sourceAdsetId}`;
            const previewEvent: Extract<CampaignManagePreviewEvent, { kind: "artifact_meta" }> = {
              kind: "artifact_meta",
              preview_id: previewId,
              ...(preview.artifact_kind !== undefined
                ? { artifact_kind: preview.artifact_kind as Extract<CampaignManagePreviewEvent, { kind: "artifact_meta" }>["artifact_kind"] }
                : {}),
              ui_action: uiAction as Extract<CampaignManagePreviewEvent, { kind: "artifact_meta" }>["ui_action"],
            };
            setActivePreviewId(previewEvent.preview_id);
            onPreview?.(previewEvent);
            return;
          }

          if (event.type === "clarification_request" && event.request) {
            const req = event.request as ClarificationRequest;
            setClarificationRequest(req);
            trackMemoryClarification(req);
            return;
          }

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

          // Sprint 6 W1 — BE pings a `presence` event between trace_id and
          // the first Claude chunk; flag the in-flight assistant message so
          // ChatMessages can swap the empty bubble for a "đang phân tích"
          // indicator. Fire-and-forget: ignored once content / thinking /
          // tool chunks land (the render guard checks them).
          if (event.type === "presence" && event.status === "thinking") {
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
                if (campaignCode && workspaceCode && adAccountId) {
                  const url = `/fb/campaign-manage/?campaignCode=${campaignCode}&workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`;
                  setMessages((prev) => {
                    const last = prev[prev.length - 1];
                    if (!last || last.role !== "assistant") return prev;
                    return [...prev.slice(0, -1), { ...last, metadata: { ...(last.metadata ?? {}), campaign_manage_url: url } }];
                  });
                }
              }
            } else if (toolName === "mcp__campaign__chat_first_get_campaign") {
              const campaignCode = extractCampaignCodeFromContent(event.content);
              if (campaignCode && workspaceCode && adAccountId) {
                const url = `/fb/campaign-manage/?campaignCode=${campaignCode}&workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`;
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
                  onPreview({
                    kind: "queue_result",
                    preview_id: lastPreviewId,
                    queue_group_id: queueGroupId,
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

          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (!last || last.role !== "assistant") return prev;
            const rest = prev.slice(0, -1);

            switch (event.type) {
              case "text":
              case "assistant_text":
              case "stream_delta":
              case "text_delta": {
                // BE 2026-05 contract: text_delta carries the chunk in
                // `delta` instead of `content`/`text`/`output`/`message`.
                // Without this case + the `event.delta` fallback the FE
                // silently dropped every text chunk and the bubble stayed
                // empty for the whole turn ("không ra kết quả luôn").
                const rawChunk = extractSseText(
                  event.delta ?? event.content ?? event.text ?? event.output ?? event.message,
                );
                if (!rawChunk) return prev;
                const chunk = normalizeAssistantText(rawChunk);
                // Trust BE's explicit flags exclusively:
                //   - finalized=true → canonical final text, replace buffer.
                //   - cumulative=true → each chunk is the running concatenation
                //     so far; replace.
                //   - default → delta, append.
                // The previous startsWith() heuristic created duplicates when
                // BE mixed delta and cumulative within one turn.
                if (event.finalized === true || event.cumulative === true) {
                  return [...rest, { ...last, content: chunk }];
                }
                return [...rest, { ...last, content: last.content + chunk }];
              }
              case "thinking":
                return [...rest, { ...last, thinkingBlocks: [...(last.thinkingBlocks ?? []), event.content as string] }];
              case "tool_use":
                return [...rest, { ...last, toolCalls: [...(last.toolCalls ?? []), { name: event.name as string, input: event.input as Record<string, unknown> | undefined, isRunning: true }] }];
              case "tool_result":
              case "tool_result_user": {
                const tools = [...(last.toolCalls ?? [])];
                const runningIdx = tools.findLastIndex((t) => t.isRunning);
                if (runningIdx !== -1) {
                  const raw = event.type === "tool_result_user" ? event.data : event.content;
                  tools[runningIdx] = { ...tools[runningIdx], result: typeof raw === "string" ? raw : JSON.stringify(raw), isRunning: false };
                }
                return [...rest, { ...last, toolCalls: tools }];
              }
              case "task_started":
                return [...rest, { ...last, subAgents: [...(last.subAgents ?? []), { taskId: event.task_id as string, description: event.description as string | undefined, status: "running" as const }] }];
              case "task_progress": {
                const agents = [...(last.subAgents ?? [])];
                const idx = agents.findIndex((a) => a.taskId === event.task_id);
                if (idx !== -1) agents[idx] = { ...agents[idx], lastTool: event.last_tool as string | undefined, tokens: event.tokens as number | undefined };
                return [...rest, { ...last, subAgents: agents }];
              }
              case "task_done": {
                const agents = [...(last.subAgents ?? [])];
                const idx = agents.findIndex((a) => a.taskId === event.task_id);
                if (idx !== -1) agents[idx] = { ...agents[idx], status: event.status as SubAgent["status"], summary: event.summary as string | undefined };
                return [...rest, { ...last, subAgents: agents }];
              }
              case "error": {
                const code = event.code as string | undefined;
                const rawMessage = event.message as string | undefined;
                const resolved = code
                  ? resolveErrorMessage(code, rawMessage)
                  : { message: rawMessage ?? "An error occurred.", retryable: false };
                return [...rest, {
                  ...last,
                  content: resolved.message,
                  errorMeta: { code, hint: resolved.hint, retryable: resolved.retryable, rawMessage },
                  isStreaming: false,
                }];
              }
              case "result": {
                if (event.session_id) agentSessionRef.current = event.session_id as string;
                const finalTools = last.toolCalls?.map((t) => (t.isRunning ? { ...t, isRunning: false } : t));
                const resultFallback = extractSseText(event.output ?? event.content ?? event.text ?? event.message);
                const completed = {
                  ...last,
                  content: last.content || (resultFallback ? normalizeAssistantText(resultFallback) : ""),
                  isStreaming: false,
                  toolCalls: finalTools,
                  resultMeta: {
                    costUsd: event.cost_usd as number | undefined,
                    turns: event.turns as number | undefined,
                    durationMs: event.duration_ms as number | undefined,
                    isError: event.is_error as boolean | undefined,
                    sessionId: event.session_id as string | undefined,
                  },
                };
                onTimestampUpdate?.(sessionId);
                return [...rest, completed];
              }
              default: return prev;
            }
          });
        if (turnComplete && !controller.signal.aborted) {
          controller.abort();
        }
      };

      // Build the SSE URL (no query — openSseStream appends `tab_id` itself).
      // Honor `stream_url` from POST /sessions response when present (BE may
      // route the stream off the /api/v2 prefix); fall back to the legacy
      // /api/v2/stream/sessions/{id} path otherwise.
      const sseUrl = (() => {
        const fromBe = streamUrlRef.current;
        if (fromBe && fromBe.length > 0) {
          const origin = fromBe.startsWith("http")
            ? ""
            : (process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "");
          return `${origin}${fromBe}`;
        }
        return `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(turnSessionId)}`;
      })();

      // Open the SSE channel FIRST, then fire POST /messages. The race
      // we're avoiding: a fast turn whose `result` event lands before the
      // subscriber is registered would be missed and the bubble would
      // hang. `subscribeOpened` resolves once the GET response is 200 OK
      // and we're reading the body — at that point BE has a subscriber
      // bound to (session_id, tab_id) and any subsequent push lands.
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
            let event: Record<string, any>;
            try { event = JSON.parse(jsonStr); } catch { return; }
            handleStreamEvent(event);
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

      // Block on the GET being live before sending the command. Bail
      // early if the signal aborts during open (user clicked Stop, or
      // session switched).
      await subscribeOpened;

      const postPromise = fetch(
        `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(turnSessionId)}/messages?agent=${snapshot.activeAgentId}`,
        {
          method: "POST",
          headers: { ...headers, "X-Client-Request-Id": clientRequestId },
          body: JSON.stringify({
            content: text,
            tab_id: tabId,
            // Opt into BE V2 streaming pipeline (NIE-37 B2): unlocks
            // the agent_thinking_started events FE renders as a
            // skeleton + stage label below, saving 1–2s of perceived
            // latency vs. the empty bubble. Default-off on BE so
            // pre-opt-in clients still work.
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
        },
      );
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
        if ((err as Error).name === "AbortError") return;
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

      await subscribePromise;
    } catch (err: unknown) {
      const isAbort =
        (err instanceof Error && err.name === "AbortError") ||
        (typeof err === "object" &&
          err !== null &&
          "name" in err &&
          (err as { name?: unknown }).name === "AbortError");
      // D3 — surface unexpected failures to Sentry. Skip pure user-aborts
      // and happy-path completions (both abort the controller intentionally).
      const shouldReport =
        !isAbort ||
        (abortReasonRef.current !== "user" &&
          abortReasonRef.current !== "completion");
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
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.role !== "assistant" || !last.isStreaming) return prev;
        return [...prev.slice(0, -1), { ...last, isStreaming: false }];
      });
      setIsStreaming(false);
      inFlightRef.current = false;
      abortRef.current = null;
      // Don't reset abortReasonRef here — outer code may inspect it post-finally
      // (currently no one does, but keep it as the post-mortem signal).
    }
  }, [isStreaming, messages, sessionId, onTitleUpdate, onTimestampUpdate, adAccountId, onPreview, workspaceCode, workspaceContext, recentAssets, setActivePreviewId, setClarificationRequest, setComposerRedirect, agentScope, model, thinking, plan]);

  // Keep a stable ref so the drain effect below can call the latest
  // sendMessage without adding it to the effect dep array (which would
  // cause spurious fires on every messages change).
  const sendMessageRef = useRef(sendMessage);
  useLayoutEffect(() => { sendMessageRef.current = sendMessage; }, [sendMessage]);

  const scheduleClarificationSend = useCallback((pending: PendingClarificationResponse, attempt = 0) => {
    if (pendingClarificationTimerRef.current) {
      clearTimeout(pendingClarificationTimerRef.current);
    }
    pendingClarificationRef.current = pending;
    const idx = Math.min(attempt, CLARIFICATION_RESPONSE_BACKOFF_MS.length - 1);
    pendingClarificationTimerRef.current = setTimeout(() => {
      pendingClarificationTimerRef.current = null;
      const queued = pendingClarificationRef.current;
      if (!queued) return;
      // Bail out if the agent is still running — drain effect re-arms us
      // after isStreaming flips false. Avoids a 409 storm if BE finalizer
      // is consistently slow.
      pendingClarificationRef.current = null;
      sendMessageRef.current(queued.text, { clarificationResponse: queued.clarificationResponse });
    }, CLARIFICATION_RESPONSE_BACKOFF_MS[idx]);
  }, []);

  useEffect(() => () => {
    if (pendingClarificationTimerRef.current) {
      clearTimeout(pendingClarificationTimerRef.current);
      pendingClarificationTimerRef.current = null;
    }
  }, []);

  // Drain a queued clarification response once the current turn ends.
  // When the user clicks a clarification option while the agent is still
  // active (is_active=True), sendMessage queues the payload here and returns
  // early. This effect fires when isStreaming flips to false (result event
  // received, reader exited). A short delay lets BE finish clearing is_active
  // after emitting the result SSE event — without it the POST races the task
  // finalizer and still returns 409.
  useEffect(() => {
    if (isStreaming) return;
    const pending = pendingClarificationRef.current;
    if (!pending) return;
    pendingClarificationRef.current = null;
    scheduleClarificationSend(pending);
  }, [isStreaming, scheduleClarificationSend]);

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
      scheduleClarificationSend({ text: label, clarificationResponse: body });
      return undefined;
    },
    [sendMessage, clarificationRequest, recordClarificationAnswers, isStreaming, scheduleClarificationSend],
  );

  const appendMessages = useCallback((msgs: ChatMessage[]) => {
    if (msgs.length === 0) return;
    setMessages((prev) => [...prev, ...msgs]);
  }, []);

  const abort = useCallback(() => {
    if (!abortRef.current) return;
    abortReasonRef.current = "user";
    abortRef.current.abort();
  }, []);

  return { messages, isStreaming, sendMessage, sendConfirmMessage, sendClarificationResponse, clearSession, abort, appendMessages };
}
