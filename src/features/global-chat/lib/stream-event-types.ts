/**
 * Discriminated union of every SSE event the global-chat hook handles.
 *
 * BE Agent v2 source-of-truth: 14 typed events defined in
 * `src/agent_sdk_v2/schemas/sse_events.py` (Pydantic discriminated union).
 * This file mirrors that schema 1-to-1 for the canonical types and keeps
 * a handful of `// LEGACY` branches FE still has handlers for; once BE
 * confirms those are no longer emitted by `/stream/sessions/*`, the
 * legacy block can drop. Per BE's own task description: "Tìm thấy
 * event.type không có trong 14 types → ping BE team".
 *
 * Optional fields use `?` rather than `| undefined` to match BE wire
 * shape (the field is OMITTED, not present-with-undefined).
 *
 * Per-branch field naming follows BE snake_case — the reducer is the
 * one place where snake_case turns into the camelCase ChatMessage
 * model. Keep this file aligned with BE; tests in
 * `stream-event-types.test.ts` lock down the most-load-bearing branches.
 */

// (No wire-type imports needed — BE schema is fully expressed inline.)

/**
 * Base envelope BE EventWrapper injects into every event. Per BE schema
 * `tab_id` is nullable — null means broadcast (every tab should render),
 * a string scopes the event to one tab and FE filters via
 * `shouldRenderForTab`.
 */
export type StreamEventCommon = {
  event_id?: string;
  session_id?: string;
  tab_id?: string | null;
  timestamp?: string;
  /** LEGACY: BE v2 schema doesn't list `trace_id` on the base envelope.
   * FE harvests it opportunistically (some events still carry it inside
   * metadata). Keep until BE confirms it's gone. */
  trace_id?: string;
  metadata?: {
    trace_id?: string;
    agent_id?: string;
    queue_ref?: unknown;
    campaign_manage_url?: string;
    [k: string]: unknown;
  };
};

// --- Handshake & terminals ----------------------------------------------

export type ConnectedEvent = StreamEventCommon & {
  type: "connected";
};

export type DoneEvent = StreamEventCommon & {
  type: "done";
  cost_usd?: number;
  duration_ms?: number;
  code?: string;
};

export type AbortedEvent = StreamEventCommon & {
  type: "aborted";
  /** BE v2 NIE-37 adds a discriminator so FE can show targeted UX
   * (`user_cancelled` shouldn't surface as an error). Optional for back-
   * compat with pre-v2 BE that omits it. */
  reason?: "user_cancelled" | "server_timeout" | "session_archived" | "force_close";
};

export type ResultEvent = StreamEventCommon & {
  type: "result";
  subtype?: string;
  cost_usd?: number;
  duration_ms?: number;
  turns?: number;
  is_error?: boolean;
  /** Final reply text when BE bundles the whole response in `output` instead
   * of streaming via text_delta — used by result-only turns. */
  output?: unknown;
  /** Same payload shape as `output` for BE flavors that key the final text
   * differently. The reducer falls back through both. */
  content?: unknown;
  text?: unknown;
  message?: unknown;
  /** Anthropic-style usage totals. */
  input_tokens?: number;
  output_tokens?: number;
  total_tokens?: number;
  cache_read_input_tokens?: number;
};

// --- Errors -------------------------------------------------------------

export type ErrorEvent = StreamEventCommon & {
  type: "error";
  /** BE v2 schema makes code+message required. FE keeps them optional to
   * tolerate any pre-v2 BE that omits them. */
  code?: string;
  message?: string;
  /** When false, the error is non-blocking (e.g. UNKNOWN_AGENT fallback)
   * and the stream continues. Defaults to true on the wire. */
  blocking?: boolean;
  /** Set by the UNKNOWN_AGENT fallback so FE can switch the chip. */
  suggested_agent?: string | null;
};

// --- Text streaming ------------------------------------------------------

/**
 * BE v2 streams output through two events:
 *   - `text`:        full-round joined text, sent with `finalized=true` at
 *                    end of each agent round.
 *   - `stream_delta`: per-token delta during the round.
 *
 * Per BE confirmation (2026-05): pre-v2 aliases `assistant_text` and
 * `text_delta` are NOT emitted on `/stream/sessions/*` — they were either
 * v1 only (`assistant_text` was a Langfuse trace name, never on the wire)
 * or Anthropic SDK input-side artefacts (`text_delta` for parsing
 * content_block_delta). We keep the `delta`/`text`/`output`/`message`
 * fallback chain in the reducer because some BE adapters still echo the
 * SDK envelope verbatim; the union just declares the wire-level type.
 */
export type StreamDeltaEvent = StreamEventCommon & {
  type: "text" | "stream_delta";
  content?: unknown;
  /** Wire-level fields BE v2 doesn't emit but legacy adapters might. */
  delta?: unknown;
  text?: unknown;
  output?: unknown;
  message?: unknown;
  finalized?: boolean;
  cumulative?: boolean;
};

// --- Thinking / reasoning blocks -----------------------------------------

export type ThinkingEvent = StreamEventCommon & {
  type: "thinking";
  content: string;
  finalized?: boolean;
};

// --- Tool lifecycle ------------------------------------------------------

export type ToolUseEvent = StreamEventCommon & {
  type: "tool_use";
  id: string;
  name: string;
  input?: Record<string, unknown>;
};

export type ToolResultEvent = StreamEventCommon & {
  type: "tool_result";
  tool_use_id: string;
  /** Either a string or an array of `{type:"text", text:"..."}` blocks
   * per Anthropic SDK; `unwrapToolResultTextBlocks` handles both. */
  content: unknown;
  /** BE v2 schema field — set true when the tool failed. */
  is_error?: boolean;
};

// --- Indicators ----------------------------------------------------------

export type AgentThinkingStartedEvent = StreamEventCommon & {
  type: "agent_thinking_started";
  /** BE v2 narrows to these two stages. Pre-v2 BE may emit other strings;
   * widen to `string` only if BE confirms. */
  stage?: "preparing_context" | "calling_model";
  estimated_first_token_ms?: number | null;
  agent_id?: string | null;
};

/** BE v2 NIE-37 multi-agent switch — emitted when the agent chip rotates
 * mid-turn (e.g. specialist hands off to generalist). Tab-scoped: render
 * only when `tab_id` matches the local tab. */
export type AgentSwitchedEvent = StreamEventCommon & {
  type: "agent_switched";
  from_agent_id: string | null;
  to_agent_id: string | null;
};

/** BE v2 NIE-37 artifact lifecycle — replaces the legacy ad-hoc preview
 * events. Broadcast (tab_id=null): every tab should see the artifact. */
export type ArtifactCreatedEvent = StreamEventCommon & {
  type: "artifact_created";
  artifact_id: string;
  version_id: string;
  is_latest: boolean;
  parent_version_id: string | null;
  artifact_type: string;
  artifact_kind: "create_preview" | "edit_preview" | "duplicate_preview";
  preview_state: "proposed" | "editing" | "validated" | "locked";
  revision: number;
};

// --- Decision / enforcement (PRD-13) -------------------------------------
// BE confirmed (commit 7c36719): these two ARE emitted on /stream/sessions/*
// via _reasoning_wire.py::_block_event / _escalate_event, surfaced from
// qa_agent_native.py:349-359 when reasoning_loop_v2 (ADR-025) runs after
// the final round. Fields below match the new BE schema 1-to-1.

export type DecisionAttemptStreamEvent = StreamEventCommon & {
  type: "decision_attempt";
  status: "blocked";
  attempt_id: string;
  decision_type: string | null;
  gate_name: string;
  reason: string;
  cited_principles: unknown[];
  cited_cases: unknown[];
};

export type DecisionEventStreamEvent = StreamEventCommon & {
  type: "decision_event";
  /**
   * NAMING GOTCHA: this `event_id` is the persisted `decision_event_id`
   * (UUID of the row in BE table `decision_event`), NOT the SSE envelope's
   * `event_id` declared on `StreamEventCommon`. Both fields exist on the
   * wire under the same name but different values — payload-level is the
   * domain id, envelope-level is the transport id. Use this field as the
   * key for any FE-side de-dup against the decision_event store.
   */
  event_id: string;
  decision_type: string | null;
  /** BE only emits this event when escalation_flag=true; the flag is
   * carried explicitly so the reducer doesn't need to infer it. */
  escalation_flag: boolean;
  escalation_reason: string | null;
  /** Review SLA in hours (BE-computed). */
  sla_hours: number;
  cited_principles: unknown[];
  cited_cases: unknown[];
};

// --- Message echo (PRD-06) -----------------------------------------------

export type MessageAddedEvent = StreamEventCommon & {
  type: "message_added";
  message_id?: string;
  /** BE v2 adds 'system' for tool-bridged announcements. */
  role: "user" | "assistant" | "system";
  content?: string;
};

// `preview` and `clarification_request` were v1-only — BE confirmed v2
// replaces preview with artifact_created and routes clarifications through
// tool_result content / POST `body.clarification_response`. The FE-side
// helpers `decomposePreviewBundle` + `extractClarificationFromToolResult`
// (in ./tool-result-extractors) still derive preview/clarification payloads
// from `tool_result` content and dispatch via the onPreview callback —
// that path stays, only the wire-level event types disappear here.

// --- Union ---------------------------------------------------------------

export type StreamEvent =
  // BE v2 canonical 16 types (sse_events.py at commit 7c36719). Anything
  // not in this union is not emitted on `/stream/sessions/*`. See
  // `isKnownStreamEventType` for the runtime guard.
  | ConnectedEvent
  | DoneEvent
  | AbortedEvent
  | MessageAddedEvent
  | AgentThinkingStartedEvent
  | AgentSwitchedEvent
  | StreamDeltaEvent       // covers wire-level `text` + `stream_delta`
  | ThinkingEvent
  | ToolUseEvent
  | ToolResultEvent
  | ArtifactCreatedEvent
  | ErrorEvent
  | ResultEvent
  | DecisionAttemptStreamEvent
  | DecisionEventStreamEvent;

export type StreamEventType = StreamEvent["type"];

/**
 * Runtime validator for JSON.parse output. Returns a typed StreamEvent
 * when the `type` field matches a known branch, or `null` for parse
 * failures / unknown types. The hook's reducer has its own `default:`
 * breadcrumb that fires on unknown types — this validator returning null
 * does NOT mean "drop the frame", it means "the caller should breadcrumb
 * and skip" (preserves the existing observability behavior).
 *
 * Doesn't validate per-branch fields — that's intentional. BE has shipped
 * fields late before and FE has tolerated missing fields via `??` chains
 * for years; tightening to a per-field schema would break existing
 * working code. The narrow guard here is type-level only.
 */
const KNOWN_TYPES = new Set<string>([
  // BE v2 canonical 16 (sse_events.py @ 7c36719)
  "connected",
  "done",
  "aborted",
  "message_added",
  "agent_thinking_started",
  "agent_switched",
  "text",
  "thinking",
  "stream_delta",
  "tool_use",
  "tool_result",
  "artifact_created",
  "error",
  "result",
  "decision_attempt",
  "decision_event",
]);

export function isKnownStreamEventType(type: unknown): type is StreamEventType {
  return typeof type === "string" && KNOWN_TYPES.has(type);
}

/**
 * Exhaustiveness check for switch statements over StreamEvent.type.
 * Use as `assertNever(event)` in the `default` branch — TypeScript will
 * error at compile time if a new branch is added to StreamEvent but the
 * switch doesn't handle it. At runtime, it returns silently so a future
 * BE event type lands on the breadcrumb path instead of throwing.
 */
export function assertNever(_event: never): void {
  /* exhaustive — runtime no-op by design */
}

/**
 * BE v2 tab fan-out semantics (per BE migration spec). Every SSE event
 * arrives on every tab's subscription; FE filters at render time.
 *
 *   - `tab_id === null` → broadcast (artifact_created / error / done /
 *     aborted). Render on every tab regardless of tab id.
 *   - `tab_id === <string>` → tab-scoped (message_added /
 *     agent_thinking_started / agent_switched). Render only when it
 *     matches the local tab id.
 *
 * Pre-v2 BE doesn't always set `tab_id`; treat missing as broadcast so
 * a stale BE deployment doesn't silently drop events.
 */
export function shouldRenderForTab(
  event: { tab_id?: string | null },
  currentTabId: string,
): boolean {
  if (event.tab_id == null) return true; // null OR undefined → broadcast
  return event.tab_id === currentTabId;
}
