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

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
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
  /** Populated when SSE emits an error event with a known taxonomy code */
  errorMeta?: {
    code?: string;
    hint?: string;
    retryable: boolean;
    rawMessage?: string;
  };
  /** Arbitrary metadata from BE message_added event (PRD-06). */
  metadata?: {
    queue_ref?: QueueRef;
  };
};

export type SessionMeta = {
  id: string;
  title: string;
  updatedAt: number;
};
