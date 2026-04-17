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
};

export type SessionMeta = {
  id: string;
  title: string;
  updatedAt: number;
};
