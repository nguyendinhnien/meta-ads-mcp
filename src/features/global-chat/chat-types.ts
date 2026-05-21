import type { AgentId } from "@/lib/types/agent-objects";
import type { EnforcementDecisionType } from "@/lib/types/decision-event";
import type { PrincipleCitation, MemoryCaseCitation } from "@/lib/types/memory-citation";
import type { MemoryRecall } from "@/lib/types/memory-recall";

export type ToolCall = {
  name: string;
  input?: Record<string, unknown>;
  result?: string;
  isRunning?: boolean;
};

export type SubAgent = {
  taskId: string;
  description?: string;
  status?: "running" | "completed" | "failed" | "stopped";
  lastTool?: string;
  tokens?: number;
  summary?: string;
};

export type ResultMeta = {
  costUsd?: number;
  turns?: number;
  durationMs?: number;
  isError?: boolean;
  sessionId?: string;
};

/**
 * PRD-06 Agent Claim Contract — 3-layer truth.
 * Agent can only claim up to the layer it has observed evidence for.
 */
export type ClaimedLayer = "enqueued" | "executed" | "reconciled";

/**
 * Deep link + claim metadata for queue-producing agent actions
 * (create/edit/duplicate campaign). Populated from BE `message_added`
 * SSE event metadata.queue_ref.
 */
export type QueueRef = {
  queue_group_id: number;
  claimed_layer: ClaimedLayer;
  claimed_at: string;
  queue_url: string;
  /** Phase 2 — set when agent polls inspect_result and detects final outcome. */
  outcome?: "succeeded" | "failed" | "unknown";
};

/**
 * PRD-13 enforcement badge slot — populated when SSE emits decision_attempt
 * (block) or decision_event (escalate) mid-stream. Rendered as a colored chip
 * inside the assistant message bubble.
 */
export type EnforcementBadgeSlot =
  | {
      kind: "block";
      reason: string;
      decisionType: EnforcementDecisionType;
      gateName: string;
      attemptId: string;
    }
  | {
      kind: "escalate";
      reason: string;
      decisionType: EnforcementDecisionType;
      slaHours: number;
      eventId: string;
    };

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  /** ISO timestamp when the message was created */
  createdAt?: string;
  /** True while SSE chunks are still arriving for this message */
  isStreaming?: boolean;
  /** Agent thinking/reasoning blocks */
  thinkingBlocks?: string[];
  /** Tool invocations with input and result */
  toolCalls?: ToolCall[];
  /** Sub-agent (task) lifecycle events */
  subAgents?: SubAgent[];
  /** Cost, turns, duration metadata from result event */
  resultMeta?: ResultMeta;
  /**
   * Active agent id snapshotted at fetch start. Lets the chat thread render a
   * "replied by" badge when the user switched chips mid-stream. See
   * useGlobalChatMessages — value is sourced from useAgentScope().scope.
   */
  respondedByAgentId?: AgentId;
  /** Populated when SSE emits an error event with a known taxonomy code,
   *  or when the chat hook maps a network/transport failure into a UX bubble. */
  errorMeta?: {
    code?: string;
    /** Optional pre-rendered message — overrides the V2_ERROR_MESSAGES lookup
     *  when the hook already mapped the failure (e.g. via mapNetworkError). */
    message?: string;
    hint?: string;
    /** When omitted, the ErrorCard defaults to retryable unless the code is
     *  on the non-retryable deny-list. BE may still set this explicitly. */
    retryable?: boolean;
    rawMessage?: string;
  };
  /** Arbitrary metadata from BE message_added event (PRD-06). */
  metadata?: {
    queue_ref?: QueueRef;
    campaign_manage_url?: string;
  };
  /** PRD-13 enforcement chip — populated by SSE decision_attempt/decision_event handlers. */
  enforcementBadge?: EnforcementBadgeSlot;
  /** Agent V2 memory citations attached to decision_attempt/decision_event events. */
  citedPrinciples?: PrincipleCitation[];
  citedCases?: MemoryCaseCitation[];
  /** PRD-09 §10 — cross-session memory recalls resolved on this turn. */
  memoryRecalls?: MemoryRecall[];
  /** Sprint 6 W1 — BE pings `presence` SSE event between trace_id and the
   * first Claude chunk so FE can show a "đang phân tích" indicator instead
   * of a blank bubble during reasoning warmup. Cleared implicitly once
   * content / thinking / tool chunks land (the render guard checks them). */
  analysisStatus?: "thinking";
};

export type SessionMeta = {
  id: string;
  title: string;
  updatedAt: number;
  isPinned?: boolean;
};

/**
 * Raw payload shape from `GET /api/v2/sessions/{id}/messages` (BE handler
 * `src/agent_sdk_v2/routers/chat_messages.py:17`, NIE-54 expansion).
 * snake_case verbatim — `lib/session-history-api.ts` maps to `ChatMessage`.
 */
export type ServerChatMessage = {
  message_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  tool_calls?: Array<{ name: string; input?: Record<string, unknown>; result?: string }> | null;
  thinking_blocks?: string[] | null;
  /**
   * BE merges agent runtime context (`streaming_v2`, `agent_id`,
   * `memory_context`) with FE-relevant deep-link fields (`queue_ref`,
   * `campaign_manage_url`). Treat all keys as optional/nullable.
   */
  metadata?: {
    streaming_v2?: boolean;
    agent_id?: string;
    memory_context?: Record<string, unknown>;
    queue_ref?: QueueRef;
    campaign_manage_url?: string;
  } | null;
};

export type ServerSessionHistoryResponse = {
  messages: ServerChatMessage[];
  /** Cursor for the next page; null when there's no more. FE doesn't paginate yet. */
  next_cursor?: string | null;
  has_more?: boolean;
};
