import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { ServerChatMessage } from "../chat-types";
import { fetchSessionHistory, serverToClientMessage } from "./session-history-api";

describe("serverToClientMessage", () => {
  test("maps a plain user message", () => {
    const server: ServerChatMessage = {
      id: "m1",
      session_id: "s1",
      role: "user",
      content: "hi agent",
      created_at: "2026-05-14T08:00:00Z",
    };
    expect(serverToClientMessage(server)).toEqual({
      role: "user",
      content: "hi agent",
    });
  });

  test("maps an assistant message with tool calls, thinking blocks, and metadata", () => {
    const server: ServerChatMessage = {
      id: "m2",
      session_id: "s1",
      role: "assistant",
      content: "Đã tạo campaign.",
      created_at: "2026-05-14T08:00:05Z",
      tool_calls: [
        { name: "create_campaign", input: { name: "X" }, result: "queued" },
      ],
      thinking_blocks: ["Cần verify ngân sách"],
      metadata: { campaign_manage_url: "https://qa/..." },
    };
    const out = serverToClientMessage(server);
    expect(out.role).toBe("assistant");
    expect(out.content).toBe("Đã tạo campaign.");
    expect(out.toolCalls).toEqual([
      { name: "create_campaign", input: { name: "X" }, result: "queued" },
    ]);
    expect(out.thinkingBlocks).toEqual(["Cần verify ngân sách"]);
    expect(out.metadata?.campaign_manage_url).toBe("https://qa/...");
  });

  test("maps a BE error payload into errorMeta preserving retryable=false", () => {
    const server: ServerChatMessage = {
      id: "m3",
      session_id: "s1",
      role: "assistant",
      content: "",
      created_at: "2026-05-14T08:00:10Z",
      error: { code: "rate_limited", message: "Quá nhiều yêu cầu", retryable: false },
    };
    const out = serverToClientMessage(server);
    expect(out.errorMeta).toEqual({
      code: "rate_limited",
      message: "Quá nhiều yêu cầu",
      retryable: false,
    });
  });

  test("drops null/undefined optional fields rather than emitting empty arrays", () => {
    const server: ServerChatMessage = {
      id: "m4",
      session_id: "s1",
      role: "assistant",
      content: "ok",
      created_at: "2026-05-14T08:00:15Z",
      tool_calls: null,
      thinking_blocks: null,
    };
    const out = serverToClientMessage(server);
    expect(out.toolCalls).toBeUndefined();
    expect(out.thinkingBlocks).toBeUndefined();
    expect(out.metadata).toBeUndefined();
    expect(out.errorMeta).toBeUndefined();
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
            { id: "m1", session_id: "s1", role: "user", content: "hi", created_at: "2026-05-14T08:00:00Z" },
            { id: "m2", session_id: "s1", role: "assistant", content: "hello", created_at: "2026-05-14T08:00:01Z" },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "s1",
      accessToken: "tok123",
    });

    expect(result).toEqual([
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
    ]);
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
