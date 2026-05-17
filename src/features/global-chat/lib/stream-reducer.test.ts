import { describe, expect, test } from "vitest";

import type { ChatMessage } from "../chat-types";
import { extractSseText, normalizeAssistantText, reduceStreamEvent } from "./stream-reducer";
import type { StreamEvent } from "./stream-event-types";

function withAssistantPlaceholder(extra: Partial<ChatMessage> = {}): ChatMessage[] {
  return [
    { role: "user", content: "hi" },
    {
      role: "assistant",
      content: "",
      isStreaming: true,
      toolCalls: [],
      thinkingBlocks: [],
      subAgents: [],
      ...extra,
    },
  ];
}

describe("extractSseText", () => {
  test("returns string input verbatim", () => {
    expect(extractSseText("hello")).toBe("hello");
  });

  test("joins array of text blocks", () => {
    expect(extractSseText([{ text: "Hello " }, { text: "world" }])).toBe("Hello world");
  });

  test("falls back to delta.text on Anthropic SDK content_block_delta shape (B6)", () => {
    expect(
      extractSseText([
        { type: "content_block_delta", delta: { type: "text_delta", text: "Em " } },
        { type: "content_block_delta", delta: { type: "text_delta", text: "đây" } },
      ]),
    ).toBe("Em đây");
  });

  test("returns null when array has no readable blocks", () => {
    expect(extractSseText([{ foo: "bar" }, 42 as never])).toBeNull();
  });

  test("returns null on non-string non-array non-object input", () => {
    expect(extractSseText(42)).toBeNull();
    expect(extractSseText(true)).toBeNull();
    expect(extractSseText(null)).toBeNull();
  });
});

describe("normalizeAssistantText", () => {
  test("unwraps quoted JSON-encoded markdown", () => {
    const wrapped = '"**Scope:** tongits\\n- Spend: **$100**"';
    expect(normalizeAssistantText(wrapped)).toBe("**Scope:** tongits\n- Spend: **$100**");
  });

  test("leaves plain text alone", () => {
    expect(normalizeAssistantText("Chào anh!")).toBe("Chào anh!");
  });

  test("converts literal \\n in markdown that wasn't quoted", () => {
    expect(normalizeAssistantText("line1\\nline2")).toBe("line1\nline2");
  });
});

describe("reduceStreamEvent", () => {
  test("appends stream_delta chunks to the streaming bubble", () => {
    let messages = withAssistantPlaceholder();
    messages = reduceStreamEvent(messages, { type: "stream_delta", content: "Hello" } as StreamEvent);
    messages = reduceStreamEvent(messages, { type: "stream_delta", content: " world" } as StreamEvent);
    expect(messages[1].content).toBe("Hello world");
  });

  test("text finalized=true replaces buffer (end-of-round)", () => {
    // BE v2 emits per-token chunks as `stream_delta`, then closes each
    // agent round with a `text` event carrying `finalized: true` + the
    // joined round text. FE replaces the buffer with the canonical text.
    let messages = withAssistantPlaceholder();
    messages = reduceStreamEvent(messages, { type: "stream_delta", content: "He" } as StreamEvent);
    messages = reduceStreamEvent(messages, {
      type: "text",
      content: "Hello world!",
      finalized: true,
    } as StreamEvent);
    expect(messages[1].content).toBe("Hello world!");
  });

  test("cumulative=true behaves like finalized for replace mode", () => {
    let messages = withAssistantPlaceholder();
    messages = reduceStreamEvent(messages, { type: "text", content: "first", cumulative: true } as StreamEvent);
    messages = reduceStreamEvent(messages, { type: "text", content: "first half", cumulative: true } as StreamEvent);
    expect(messages[1].content).toBe("first half");
  });

  test("pulls delta from `delta` field when content/text/output absent (B6)", () => {
    let messages = withAssistantPlaceholder();
    messages = reduceStreamEvent(messages, {
      type: "stream_delta",
      delta: "first chunk",
    } as StreamEvent);
    expect(messages[1].content).toBe("first chunk");
  });

  test("tool_use appends a running tool call", () => {
    const messages = reduceStreamEvent(withAssistantPlaceholder(), {
      type: "tool_use",
      id: "call_1",
      name: "list_camps",
      input: { ad_account_id: "act_1" },
    });
    expect(messages[1].toolCalls).toHaveLength(1);
    expect(messages[1].toolCalls?.[0]).toMatchObject({
      name: "list_camps",
      input: { ad_account_id: "act_1" },
      isRunning: true,
    });
  });

  test("tool_result attaches result to the latest running tool", () => {
    let messages = reduceStreamEvent(withAssistantPlaceholder(), {
      type: "tool_use",
      id: "call_1",
      name: "list_camps",
    });
    messages = reduceStreamEvent(messages, {
      type: "tool_result",
      tool_use_id: "call_1",
      content: { rows: [{ id: "c1" }] },
    });
    expect(messages[1].toolCalls?.[0].isRunning).toBe(false);
    expect(messages[1].toolCalls?.[0].result).toBe(JSON.stringify({ rows: [{ id: "c1" }] }));
  });

  // Sub-agent task lifecycle events (task_started / task_progress / task_done)
  // were v1-only — BE v2 routes sub-agent updates through the regular
  // tool_use/tool_result flow on qa_agent_native. Reducer no longer has
  // cases for them; the assertion lives in the README / migration notes.

  test("result finalizes the bubble and stops streaming", () => {
    let messages = withAssistantPlaceholder();
    messages = reduceStreamEvent(messages, { type: "text", content: "Hello world" } as StreamEvent);
    messages = reduceStreamEvent(messages, {
      type: "result",
      session_id: "be_session",
      cost_usd: 0.001,
      duration_ms: 200,
    } as StreamEvent);
    const last = messages[1];
    expect(last.isStreaming).toBe(false);
    expect(last.content).toBe("Hello world");
    expect(last.resultMeta).toMatchObject({
      costUsd: 0.001,
      durationMs: 200,
      sessionId: "be_session",
    });
  });

  test("result-only turn pulls content from event.output", () => {
    const messages = reduceStreamEvent(withAssistantPlaceholder(), {
      type: "result",
      session_id: "be_session",
      output: '"**Scope:** tongits"',
    } as StreamEvent);
    expect(messages[1].content).toBe("**Scope:** tongits");
  });

  test("no-op events leave messages unchanged (same reference)", () => {
    const messages = withAssistantPlaceholder();
    const after = reduceStreamEvent(messages, { type: "connected" } as StreamEvent);
    expect(after).toBe(messages);
  });

  test("returns messages unchanged when no assistant placeholder", () => {
    const messages: ChatMessage[] = [{ role: "user", content: "hi" }];
    const after = reduceStreamEvent(messages, { type: "text", content: "x" } as StreamEvent);
    expect(after).toBe(messages);
  });

  test("error event attaches errorMeta and stops streaming", () => {
    const messages = reduceStreamEvent(withAssistantPlaceholder(), {
      type: "error",
      code: "RATE_LIMITED",
      message: "Too many requests",
    });
    const last = messages[1];
    expect(last.isStreaming).toBe(false);
    expect(last.errorMeta?.code).toBe("RATE_LIMITED");
  });
});
