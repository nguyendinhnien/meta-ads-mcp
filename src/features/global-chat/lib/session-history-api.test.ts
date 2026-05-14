import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { ServerChatMessage } from "../chat-types";
import { fetchSessionHistory, serverToClientMessage } from "./session-history-api";

describe("serverToClientMessage", () => {
  test("maps a plain user message", () => {
    const server: ServerChatMessage = {
      message_id: "msg_1",
      role: "user",
      content: "hi agent",
      created_at: "2026-05-14T08:00:00Z",
      metadata: { streaming_v2: true, agent_id: "generalist" },
    };
    const out = serverToClientMessage(server);
    expect(out.role).toBe("user");
    expect(out.content).toBe("hi agent");
    expect(out.respondedByAgentId).toBe("generalist");
  });

  test("maps an assistant message with tool calls, thinking blocks, queue_ref, and agent attribution", () => {
    const server: ServerChatMessage = {
      message_id: "msg_2",
      role: "assistant",
      content: "Đã tạo campaign.",
      created_at: "2026-05-14T08:00:05Z",
      tool_calls: [
        { name: "create_campaign", input: { name: "X" }, result: "queued" },
      ],
      thinking_blocks: ["Cần verify ngân sách"],
      metadata: {
        agent_id: "create_campaign_agent",
        campaign_manage_url: "https://qa/...",
        queue_ref: {
          queue_group_id: 7,
          claimed_layer: "enqueued",
          claimed_at: "2026-05-14T08:00:06Z",
          queue_url: "https://qa/queue/7",
        },
      },
    };
    const out = serverToClientMessage(server);
    expect(out.toolCalls).toEqual([
      { name: "create_campaign", input: { name: "X" }, result: "queued" },
    ]);
    expect(out.thinkingBlocks).toEqual(["Cần verify ngân sách"]);
    expect(out.metadata?.campaign_manage_url).toBe("https://qa/...");
    expect(out.metadata?.queue_ref?.queue_group_id).toBe(7);
    expect(out.respondedByAgentId).toBe("create_campaign_agent");
  });

  test("drops null/undefined optional fields and omits metadata when no FE-relevant key present", () => {
    const server: ServerChatMessage = {
      message_id: "msg_3",
      role: "assistant",
      content: "ok",
      created_at: "2026-05-14T08:00:15Z",
      tool_calls: null,
      thinking_blocks: null,
      metadata: null,
    };
    const out = serverToClientMessage(server);
    expect(out.toolCalls).toBeUndefined();
    expect(out.thinkingBlocks).toBeUndefined();
    expect(out.metadata).toBeUndefined();
    expect(out.respondedByAgentId).toBeUndefined();
  });

  test("does NOT emit ChatMessage.metadata when BE metadata only carries agent_id / streaming_v2", () => {
    // Real BE shape for sessions without tool use — agent_id alone shouldn't
    // synthesize a queue_ref/campaign_manage_url envelope.
    const server: ServerChatMessage = {
      message_id: "msg_4",
      role: "assistant",
      content: "hello",
      created_at: "2026-05-14T08:00:20Z",
      metadata: { streaming_v2: true, agent_id: "generalist" },
    };
    const out = serverToClientMessage(server);
    expect(out.metadata).toBeUndefined();
    expect(out.respondedByAgentId).toBe("generalist");
  });
});

describe("fetchSessionHistory", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("calls GET /sessions/{id}/messages with Bearer auth and returns transformed messages", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          messages: [
            { message_id: "msg_1", role: "user", content: "hi", created_at: "2026-05-14T08:00:00Z", metadata: { streaming_v2: true, agent_id: "generalist" } },
            { message_id: "msg_2", role: "assistant", content: "hello", created_at: "2026-05-14T08:00:01Z", metadata: null },
          ],
          next_cursor: null,
          has_more: false,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "s1",
      accessToken: "tok123",
    });

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ role: "user", content: "hi", respondedByAgentId: "generalist" });
    expect(result[1]).toMatchObject({ role: "assistant", content: "hello" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/sessions/s1/messages");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer tok123");
  });

  test("returns [] on 404 (session not found / never persisted)", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response("not found", { status: 404 }),
    );
    const result = await fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "missing",
      accessToken: "tok",
    });
    expect(result).toEqual([]);
  });

  test("throws mapped error on 401 so caller can surface auth UX", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response("unauth", { status: 401 }),
    );
    await expect(
      fetchSessionHistory({
        baseUrl: "https://api.test",
        sessionId: "s1",
        accessToken: "bad",
      }),
    ).rejects.toThrow(/401/);
  });

  test("respects AbortSignal", async () => {
    const controller = new AbortController();
    const makeAbortError = () => {
      const e = new Error("aborted");
      e.name = "AbortError";
      return e;
    };
    vi.mocked(globalThis.fetch).mockImplementation((_url, init) => {
      return new Promise((_, reject) => {
        if (init?.signal?.aborted) {
          reject(makeAbortError());
          return;
        }
        init?.signal?.addEventListener("abort", () => reject(makeAbortError()));
      });
    });
    const promise = fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "s1",
      accessToken: "tok",
      signal: controller.signal,
    });
    controller.abort();
    await expect(promise).rejects.toThrow(/abort/i);
  });
});
