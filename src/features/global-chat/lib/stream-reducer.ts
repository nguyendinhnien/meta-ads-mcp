/**
 * Pure reducer for SSE events that mutate the assistant bubble.
 *
 * Why pure: until now the reducer lived inside `setMessages((prev) => ...)`
 * in the hook and quietly mutated closure refs (agentSessionRef on result,
 * onTimestampUpdate before F-04 moved it out). That made it impossible to
 * unit-test event handling in isolation and meant StrictMode double-invokes
 * could fire side-effects twice. This module takes `(messages, event)` and
 * returns the next `messages` array — nothing else. Side effects (Sentry
 * breadcrumbs, agentSessionRef updates, timestamp pings) stay in the
 * caller's `handleStreamEvent` orchestrator.
 *
 * Events that don't directly mutate the bubble (connected, done, aborted,
 * presence, message_added, preview, clarification_request, decision_*,
 * agent_thinking_started) are no-ops here; the caller dispatches them via
 * different paths. The reducer returns `messages` unchanged for those so
 * callers can pass any event through without branching.
 */

import type { ChatMessage } from "../chat-types";
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import { firstNonBlank } from "../query-context";
import type { StreamEvent } from "./stream-event-types";

/** Pull a text chunk out of one of BE's many envelope shapes. Recurses one
 * level into object/array content because Claude SDK forwards text inside
 * `content_block_delta` blocks. */
export function extractSseText(raw: unknown): string | null {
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
      else if (block.delta && typeof block.delta === "object") {
        // B6 (text-loss fix): Anthropic SDK native shape hides chunks
        // inside `delta`. Fall through here so they don't drop silently.
        const d = block.delta as Record<string, unknown>;
        if (typeof d.text === "string") chunks.push(d.text);
        else if (typeof d.content === "string") chunks.push(d.content);
      }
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

/** Unwrap a JSON-encoded markdown string and convert escaped newlines.
 * BE sometimes forwards the SDK's escaped form verbatim — this puts the
 * markdown into a renderable state. */
export function normalizeAssistantText(raw: string): string {
  const trimmed = raw.trim();
  const wrappedByQuotes = trimmed.startsWith("\"") && trimmed.endsWith("\"");
  const hasEscapedNewlines = trimmed.includes("\\n");
  const looksLikeMarkdown =
    trimmed.includes("**") || trimmed.includes("|---") || trimmed.includes("---");

  let normalized = raw;
  if (wrappedByQuotes && (hasEscapedNewlines || looksLikeMarkdown)) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "string") normalized = parsed;
    } catch {
      /* not a JSON string literal — keep the original */
    }
  }
  if (!normalized.includes("\n") && normalized.includes("\\n")) {
    normalized = normalized.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
  }
  return normalized;
}

/**
 * Apply one SSE event to the message list. Pure: `messages` is treated as
 * immutable, the returned array is either the same reference (no change)
 * or a new array (event mutated the last assistant bubble).
 *
 * Pre-condition: caller has already filtered out stale-replay events and
 * dispatched the side-effect-only events (preview/clarification/etc). The
 * events this reducer handles all target the in-flight assistant bubble.
 */
export function reduceStreamEvent(
  messages: ChatMessage[],
  event: StreamEvent,
): ChatMessage[] {
  const last = messages[messages.length - 1];
  if (!last || last.role !== "assistant") return messages;
  const rest = messages.slice(0, -1);

  switch (event.type) {
    case "text":
    case "stream_delta": {
      const rawChunk = extractSseText(
        event.delta ?? event.content ?? event.text ?? event.output ?? event.message,
      );
      if (!rawChunk) return messages;
      const chunk = normalizeAssistantText(rawChunk);
      // Trust BE's explicit flags exclusively:
      //   - finalized=true → canonical final text, replace buffer.
      //   - cumulative=true → each chunk is the running concatenation so
      //     far; replace.
      //   - default → delta, append.
      if (event.finalized === true || event.cumulative === true) {
        return [...rest, { ...last, content: chunk }];
      }
      return [...rest, { ...last, content: last.content + chunk }];
    }
    case "thinking":
      return [...rest, {
        ...last,
        thinkingBlocks: [...(last.thinkingBlocks ?? []), event.content],
      }];
    case "tool_use":
      return [...rest, {
        ...last,
        toolCalls: [
          ...(last.toolCalls ?? []),
          { name: event.name, input: event.input, isRunning: true },
        ],
      }];
    case "tool_result": {
      const tools = [...(last.toolCalls ?? [])];
      const runningIdx = tools.findLastIndex((t) => t.isRunning);
      if (runningIdx !== -1) {
        const raw = event.content;
        tools[runningIdx] = {
          ...tools[runningIdx],
          result: typeof raw === "string" ? raw : JSON.stringify(raw),
          isRunning: false,
        };
      }
      return [...rest, { ...last, toolCalls: tools }];
    }
    case "error": {
      const code = event.code;
      const rawMessage = event.message;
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
      const finalTools = last.toolCalls?.map((t) =>
        t.isRunning ? { ...t, isRunning: false } : t,
      );
      const resultFallback = extractSseText(
        event.output ?? event.content ?? event.text ?? event.message,
      );
      return [...rest, {
        ...last,
        content: last.content || (resultFallback ? normalizeAssistantText(resultFallback) : ""),
        isStreaming: false,
        toolCalls: finalTools,
        resultMeta: {
          costUsd: event.cost_usd,
          turns: event.turns,
          durationMs: event.duration_ms,
          isError: event.is_error,
          sessionId: typeof event.session_id === "string" ? event.session_id : undefined,
        },
      }];
    }
    // No-op events — dispatched by the caller via different paths; the
    // reducer leaves messages untouched. Listed explicitly so the
    // exhaustiveness check below catches future event types that need a
    // new branch.
    case "connected":
    case "done":
    case "aborted":
    case "agent_thinking_started":
    case "agent_switched":           // BE v2 NIE-37
    case "artifact_created":          // BE v2 NIE-37 (replaces ad-hoc preview)
    case "message_added":
    case "decision_attempt":
    case "decision_event":
      return messages;
    default: {
      // Exhaustiveness gate. If a new event type is added to
      // StreamEvent but no branch above handles it, TypeScript errors
      // here at compile time. Runtime returns `messages` unchanged so a
      // post-deploy BE that emits something new is a no-op + breadcrumb
      // (see hook's `sse.unknown_event_type` guard) rather than a crash.
      const _exhaustive: never = event;
      void _exhaustive;
      return messages;
    }
  }
}
