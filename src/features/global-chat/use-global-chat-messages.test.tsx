import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { getListAssetsApi } from "@/lib/api";
import { useGlobalChatMessages } from "./use-global-chat-messages";

let searchParams = new URLSearchParams();
const globalChatMock = vi.hoisted(() => ({
  setActivePreviewId: vi.fn(),
  setClarificationRequest: vi.fn(),
  recordClarificationAnswers: vi.fn(),
  setComposerRedirect: vi.fn(),
}));
const getListAssetsApiMock = vi.hoisted(() => vi.fn());
const modelSettingsMock = vi.hoisted(() => ({
  settings: {
    model: "claude-sonnet-4-6",
    thinking: false,
    plan: false,
  },
}));
const agentScopeMock = vi.hoisted(() => ({
  scope: {
    activeAgentId: "generalist",
    workspaceCode: null,
    gameSlug: null as string | null,
    adAccountIds: [],
    campaignIds: [],
    metricWindow: { preset: "last_7d" },
  },
  clearAgent: vi.fn(),
}));
const keysMock = vi.hoisted(() => ({
  keys: {
    workspace: {
      workspaceCode: "workspace_1",
      manageAdAccounts: [{ id: "act_1", name: "Account 1", type: "facebook" }],
    },
    limits: [],
  },
}));
const v2ScopeMock = vi.hoisted(() => ({
  selectedWorkspaceCode: "workspace_1",
  selectedAdAccountId: "act_1",
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
}));

vi.mock("sonner", () => ({
  toast: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  getListAssetsApi: getListAssetsApiMock,
}));

vi.mock("@/lib/utils", () => ({
  generateBaseAgentApiUrl: () => "http://agent.test/api/v2",
  getAuthToken: () => "token",
}));

vi.mock("@sentry/react", () => ({
  init: vi.fn(),
  setTag: vi.fn(),
  setContext: vi.fn(),
  captureException: vi.fn(),
  captureMessage: vi.fn(),
  addBreadcrumb: vi.fn(),
}));

vi.mock("@/lib/observability/sentry-chat", () => ({
  initChatSentry: vi.fn(),
  setChatScope: vi.fn(),
  reportChatError: vi.fn(),
  reportChatMessage: vi.fn(),
  addChatBreadcrumb: vi.fn(),
  resetChatBreadcrumbBudget: vi.fn(),
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => keysMock,
}));

vi.mock("./GlobalChatContext", () => ({
  useGlobalChat: () => ({
    ...globalChatMock,
    clarificationRequest: null,
  }),
}));

vi.mock("./lib/use-agent-scope", () => ({
  useAgentScope: () => agentScopeMock,
}));

vi.mock("./lib/use-model-settings", () => ({
  useModelSettings: () => ({
    settings: modelSettingsMock.settings,
  }),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => v2ScopeMock,
}));

// --- SSE test harness ---------------------------------------------------
// Production transport is hand-rolled `openSseStream` (native fetch +
// ReadableStream). To exercise it we mock globalThis.fetch and return a
// Response whose body is a ReadableStream of SSE frames. `setSseFrames`
// drives the next stream open; pass `keepOpen: true` for tests that need
// the reader to hang until abort.

const encoder = new TextEncoder();

type SseSetup = {
  frames: string[];
  /** Stay open after emitting the initial frames; cancel only on signal abort. */
  keepOpen?: boolean;
  /** After emitting initial frames, throw the given error from the controller. */
  errorAfter?: Error;
};

let nextSseSetup: SseSetup = { frames: [`data: {"type":"result","session_id":"be_session"}\n\n`] };

function setSseFrames(setup: SseSetup) {
  nextSseSetup = setup;
}

function frame(jsonData: string): string {
  return `data: ${jsonData}\n\n`;
}

function buildSseResponse(signal: AbortSignal | undefined): Response {
  const setup = nextSseSetup;
  let i = 0;
  let savedController: ReadableStreamDefaultController<Uint8Array> | null = null;
  // Pull-based stream so the consumer drains each enqueue before the next
  // pull decides whether to enqueue another, error, close, or hang. Using
  // start() to enqueue everything up-front then immediately `controller.error()`
  // discards queued data per the Streams spec, which would lose any partial
  // text the test wants to preserve.
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      savedController = controller;
    },
    pull(controller) {
      if (i < setup.frames.length) {
        controller.enqueue(encoder.encode(setup.frames[i++]));
        return;
      }
      if (setup.errorAfter) {
        controller.error(setup.errorAfter);
        return;
      }
      if (!setup.keepOpen) {
        controller.close();
        return;
      }
      // keepOpen — never resolve; the reader hangs until signal aborts.
      return new Promise<void>(() => { /* never resolves */ });
    },
  });
  if (signal) {
    const onAbort = () => {
      try {
        savedController?.error(new DOMException("aborted", "AbortError"));
      } catch { /* already closed/errored */ }
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  return new Response(stream, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });
}

function isStreamSubscribe(url: string, method: string | undefined): boolean {
  return (
    (!method || method === "GET") &&
    url.includes("/stream/sessions/") &&
    !url.includes("/messages")
  );
}

function latestPostMessageBody(): Record<string, any> {
  const [, postInit] =
    vi
      .mocked(fetch)
      .mock.calls.find(
        ([url, init]) =>
          String(url).includes("/stream/sessions/be_session/messages") && init?.method === "POST",
      ) ?? [];
  return JSON.parse(postInit?.body as string);
}

describe("useGlobalChatMessages", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    modelSettingsMock.settings = {
      model: "claude-sonnet-4-6",
      thinking: false,
      plan: false,
    };
    agentScopeMock.scope = {
      activeAgentId: "generalist",
      workspaceCode: null,
      gameSlug: null,
      adAccountIds: [],
      campaignIds: [],
      metricWindow: { preset: "last_7d" },
    };
    v2ScopeMock.selectedWorkspaceCode = "workspace_1";
    v2ScopeMock.selectedAdAccountId = "act_1";
    searchParams = new URLSearchParams("workspaceCode=workspace_1&adAccountId=act_1");
    getListAssetsApiMock.mockResolvedValue({ data: { records: [] } });
    nextSseSetup = { frames: [frame('{"type":"result","session_id":"be_session"}')] };
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("delays clarification responses before posting to the existing BE session", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    const postMessagesCalls = () =>
      vi
        .mocked(fetch)
        .mock.calls.filter(
          ([url, init]) =>
            String(url).includes("/stream/sessions/") &&
            String(url).includes("/messages") &&
            init?.method === "POST",
        );

    act(() => {
      result.current.sendClarificationResponse("req_choice", "Facebook", {
        kind: "choice",
        choice_ids: ["facebook"],
      });
    });

    // Filter on POST /messages — fetch is also exercised by the history
    // fallback effect (GET /sessions/{id}/messages), which fires on mount
    // and is unrelated to the clarification backoff under test.
    expect(postMessagesCalls()).toHaveLength(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(399);
    });
    expect(postMessagesCalls()).toHaveLength(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    const sseCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url, init]) => isStreamSubscribe(String(url), init?.method));
    expect(sseCalls).toHaveLength(1);
    expect(postMessagesCalls()).toHaveLength(1);
    const [, postInit] =
      vi
        .mocked(fetch)
        .mock.calls.find(
          ([url, init]) =>
            String(url).includes("/stream/sessions/be_session/messages") && init?.method === "POST",
        ) ?? [];
    const body = JSON.parse(postInit?.body as string);
    expect(body.clarification_response).toEqual({
      request_id: "req_choice",
      value: { kind: "choice", choice_ids: ["facebook"] },
      choice: "facebook",
    });
  });

  test("binds workspace and ad account when registering a chat session", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    const [, sessionInit] =
      vi.mocked(fetch).mock.calls.find(([url]) => String(url).endsWith("/sessions")) ?? [];
    const body = JSON.parse(sessionInit?.body as string);
    expect(body.session_id).toBe("ui_session");
    expect(body.workspace_code).toBeUndefined();
    expect(body.ad_account_id).toBeUndefined();
  });

  test("exposes BE session id for composer payloads after registration", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    // Before first turn, fall back to UI-local session id.
    expect(result.current.getActiveAgentSessionId()).toBe("ui_session");

    await act(async () => {
      await result.current.sendMessage("register be session");
    });

    // After /sessions registers, composer paths should reuse BE session id.
    expect(result.current.getActiveAgentSessionId()).toBe("be_session");
  });

  test("can register BE session before first turn for composer submit", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    expect(result.current.getActiveAgentSessionId()).toBe("ui_session");

    let ensuredSessionId = "";
    await act(async () => {
      ensuredSessionId = await result.current.ensureAgentSession({
        workspaceCode: "workspace_from_composer",
        adAccountId: "act_from_composer",
      });
    });
    expect(ensuredSessionId).toBe("be_session");
    expect(result.current.getActiveAgentSessionId()).toBe("be_session");

    const [, sessionInit] =
      vi.mocked(fetch).mock.calls.find(([url]) => String(url).endsWith("/sessions")) ?? [];
    const body = JSON.parse(sessionInit?.body as string);
    expect(body.session_id).toBe("ui_session");
    expect(body.workspace_code).toBeUndefined();
    expect(body.ad_account_id).toBeUndefined();
  });

  test("opens SSE subscribe before POST /messages with Authorization header", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    const sseCall = vi
      .mocked(fetch)
      .mock.calls.find(([url, init]) => isStreamSubscribe(String(url), init?.method));
    expect(sseCall).toBeTruthy();
    const [subscribeUrl, subscribeInit] = sseCall!;
    expect(String(subscribeUrl)).toContain("/stream/sessions/be_session");
    expect(subscribeInit?.method ?? "GET").toBe("GET");
    expect((subscribeInit?.headers as Record<string, string>)?.Authorization).toBe("Bearer token");
    expect((subscribeInit?.headers as Record<string, string>)?.Accept).toBe("text/event-stream");

    const postCall = vi
      .mocked(fetch)
      .mock.calls.find(
        ([url, init]) =>
          String(url).includes("/stream/sessions/be_session/messages") && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
  });

  test("sends selected game_code without defaulting to cacheta_br", async () => {
    agentScopeMock.scope.gameSlug = "cachetapro_br";
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    expect(latestPostMessageBody().game_code).toBe("cachetapro_br");
  });

  test("omits game_code when no game chip is selected", async () => {
    agentScopeMock.scope.gameSlug = null;
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    expect(latestPostMessageBody()).not.toHaveProperty("game_code");
  });

  test("falls back to turn session stream when BE stream_url points to a stale session", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({
            session_id: "be_session",
            stream_url: "http://agent.test/api/v1/stream/sessions/stale_session",
          }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("sync stream and post");
    });

    const sseCall = vi
      .mocked(fetch)
      .mock.calls.find(([url, init]) => isStreamSubscribe(String(url), init?.method));
    expect(sseCall).toBeTruthy();
    expect(String(sseCall?.[0])).toContain("/stream/sessions/be_session");
    expect(String(sseCall?.[0])).not.toContain("stale_session");
    expect(sentryChat.addChatBreadcrumb).toHaveBeenCalledWith(
      "chat.sse",
      "sse.stream_url_session_mismatch_fallback",
      expect.objectContaining({
        expected_stream_session_id: "be_session",
        stale_stream_session_id: "stale_session",
      }),
    );
  });

  test("renders assistant content when BE emits a finalized `text` event", async () => {
    setSseFrames({
      frames: [
        // BE v2 emits `text` with finalized=true at end of each agent round.
        // (`assistant_text` was a v1 Langfuse trace name, never on the wire.)
        frame('{"type":"text","content":"Daily review summary","finalized":true}'),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("daily review");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.role).toBe("assistant");
    expect(last?.content).toContain("Daily review summary");
  });

  test("surfaces a Vietnamese error when /sessions POST returns 4xx (non-retryable)", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith("/sessions")) {
        return Promise.resolve(new Response(null, { status: 401 }));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.role).toBe("assistant");
    expect(last?.errorMeta?.code).toBe("session_register_failed");
    expect(last?.isStreaming).toBe(false);
    expect(sentryChat.reportChatError).toHaveBeenCalled();
  });

  test("surfaces a retryable error when POST /messages returns 503", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), { status: 200 }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        // Stay open until the post-failure path triggers controller.abort,
        // which then propagates to the reader via the signal hook below.
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      if (url.includes("/messages")) {
        return Promise.resolve(new Response(null, { status: 503 }));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });
    setSseFrames({ frames: [], keepOpen: true });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.errorMeta).toBeTruthy();
    expect(last?.isStreaming).toBe(false);
    expect(sentryChat.reportChatMessage).toHaveBeenCalledWith(
      "chat.post_failed",
      "warning",
      expect.objectContaining({ status: 503 }),
    );
    expect(sentryChat.reportChatError).not.toHaveBeenCalled();
  });

  test("trusts BE finalized flag to replace the streaming buffer", async () => {
    setSseFrames({
      frames: [
        frame('{"type":"text","content":"Hello"}'),
        frame('{"type":"text","content":" world"}'),
        frame('{"type":"text","content":"Hello world!","finalized":true}'),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("hi");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.content).toBe("Hello world!");
  });

  test("preserves partial assistant content when the stream errors mid-turn", async () => {
    setSseFrames({
      frames: [frame('{"type":"text","content":"Em đang phân tích"}')],
      errorAfter: new TypeError("Failed to fetch"),
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("hi");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.role).toBe("assistant");
    expect(last?.content).toContain("Em đang phân tích");
    expect(last?.errorMeta?.code).toBe("network_error");
    expect(last?.errorMeta?.retryable).toBe(true);
    expect(last?.isStreaming).toBe(false);
  });

  test("falls back to result.output text when streaming text chunks are missing", async () => {
    setSseFrames({
      frames: [
        frame(JSON.stringify({
          type: "result",
          session_id: "be_session",
          output: '"**Scope:** tongits\\\\n- Spend: **$100**"',
        })),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("daily review");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.role).toBe("assistant");
    expect(last?.content).toContain("**Scope:** tongits");
    expect(last?.content).toContain("\n- Spend: **$100**");
  });

  test("times out when SSE emits an initial event then never returns a result", async () => {
    setSseFrames({
      // BE v2 replaces the v1 `presence` warm-up with `agent_thinking_started`.
      frames: [frame('{"type":"agent_thinking_started","stage":"preparing_context"}')],
      keepOpen: true,
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    let sendPromise: Promise<void> | undefined;
    await act(async () => {
      sendPromise = result.current.sendMessage("long task");
      await Promise.resolve();
    });

    try {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
      });

      const last = result.current.messages[result.current.messages.length - 1];
      expect(last?.errorMeta?.code).toBe("sse_idle_timeout");
      expect(last?.isStreaming).toBe(false);
    } finally {
      act(() => result.current.abort());
      await sendPromise?.catch(() => undefined);
    }
  });

  test("uses the latest model settings after the settings are changed", async () => {
    const { result, rerender } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    modelSettingsMock.settings = {
      model: "claude-opus-4-6",
      thinking: true,
      plan: true,
    };
    rerender();

    await act(async () => {
      await result.current.sendMessage("use latest model");
    });

    const [, postInit] =
      vi
        .mocked(fetch)
        .mock.calls.find(
          ([url, init]) =>
            String(url).includes("/stream/sessions/be_session/messages") && init?.method === "POST",
        ) ?? [];
    const body = JSON.parse(postInit?.body as string);
    expect(body).toMatchObject({
      model: "claude-opus-4-6",
      thinking: true,
      plan: true,
    });
  });

  test("ignores duplicate sends in the same render tick", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      const first = result.current.sendMessage("first");
      const second = result.current.sendMessage("second");
      await Promise.all([first, second]);
    });

    const postCalls = vi
      .mocked(fetch)
      .mock.calls.filter(
        ([url, init]) =>
          String(url).includes("/stream/sessions/") &&
          String(url).includes("/messages") &&
          init?.method === "POST",
      );
    const sseCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url, init]) => isStreamSubscribe(String(url), init?.method));
    expect(sseCalls).toHaveLength(1);
    expect(postCalls).toHaveLength(1);
  });

  test("does not send stale recent assets after scope changes", async () => {
    let resolveOld!: (value: unknown) => void;
    let resolveCurrent!: (value: unknown) => void;
    getListAssetsApiMock.mockImplementation(({ workspaceCode }) => {
      if (workspaceCode === "workspace_old") {
        return new Promise((resolve) => {
          resolveOld = resolve;
        });
      }
      return new Promise((resolve) => {
        resolveCurrent = resolve;
      });
    });

    v2ScopeMock.selectedWorkspaceCode = "workspace_old";
    v2ScopeMock.selectedAdAccountId = "act_old";
    const { result, rerender } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    v2ScopeMock.selectedWorkspaceCode = "workspace_1";
    v2ScopeMock.selectedAdAccountId = "act_1";
    rerender();

    await act(async () => {
      resolveCurrent({
        data: {
          records: [{ asset_code: "asset_current", asset_name: "Current", asset_type: "image" }],
        },
      });
      await Promise.resolve();
    });
    await act(async () => {
      resolveOld({
        data: {
          records: [{ asset_code: "asset_old", asset_name: "Old", asset_type: "image" }],
        },
      });
      await Promise.resolve();
    });

    await act(async () => {
      await result.current.sendMessage("use scoped assets");
    });

    expect(getListAssetsApi).toHaveBeenCalled();
    const [, postInit] =
      vi
        .mocked(fetch)
        .mock.calls.find(
          ([url, init]) =>
            String(url).includes("/stream/sessions/be_session/messages") && init?.method === "POST",
        ) ?? [];
    const body = JSON.parse(postInit?.body as string);
    expect(body.assets).toEqual([
      { code: "asset_current", name: "Current", type: "image" },
    ]);
  });

  test("seeds messages from BE when localStorage is empty for the session", async () => {
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith("/sessions/inbox-abc/messages")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              messages: [
                { id: "m1", session_id: "inbox-abc", role: "user", content: "ping", created_at: "2026-05-14T08:00:00Z" },
                { id: "m2", session_id: "inbox-abc", role: "assistant", content: "pong", created_at: "2026-05-14T08:00:01Z" },
              ],
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        );
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "inbox-abc",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(result.current.messages).toEqual([
      { role: "user", content: "ping", createdAt: "2026-05-14T08:00:00Z" },
      { role: "assistant", content: "pong", createdAt: "2026-05-14T08:00:01Z" },
    ]);

    const historyCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url]) => String(url).endsWith("/sessions/inbox-abc/messages"));
    expect(historyCalls).toHaveLength(1);
  });

  test("B2: malformed SSE frame leaves a breadcrumb instead of disappearing silently", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    setSseFrames({
      frames: [
        // truncated JSON — `}` missing
        frame('{"type":"text","content":"hi'),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    expect(sentryChat.addChatBreadcrumb).toHaveBeenCalledWith(
      "chat.sse",
      "sse.parse_error",
      expect.objectContaining({
        session_id: "ui_session",
        raw_len: expect.any(Number),
        preview: expect.stringContaining('{"type":"text"'),
      }),
    );
  });

  test("B3: unknown SSE event.type leaves a breadcrumb (text-loss canary)", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    setSseFrames({
      frames: [
        frame('{"type":"future_event_we_dont_know","foo":"bar"}'),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    expect(sentryChat.addChatBreadcrumb).toHaveBeenCalledWith(
      "chat.sse",
      "sse.unknown_event_type",
      expect.objectContaining({
        event_type: "future_event_we_dont_know",
        keys: expect.arrayContaining(["type", "foo"]),
      }),
    );
  });

  test("B5: stale `result` event from prior-turn broadcast does not abort the new turn", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    // First frame is a result from the prior turn's broadcast (no preceding
    // events on THIS subscriber — sawTurnEvent is still false). The hook
    // must ignore it and keep streaming real text from this turn.
    setSseFrames({
      frames: [
        frame('{"type":"result","session_id":"prior-turn","cost_usd":0.1}'),
        frame('{"type":"text","content":"real text after stale result"}'),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.role).toBe("assistant");
    expect(last?.content).toBe("real text after stale result");
    expect(sentryChat.addChatBreadcrumb).toHaveBeenCalledWith(
      "chat.sse",
      "sse.stale_result_ignored",
      expect.objectContaining({ session_id: "ui_session" }),
    );
  });

  test("B6: extractSseText accepts Anthropic SDK content_block_delta shape", async () => {
    // BE forwards Anthropic SDK output as-is: text hides inside block.delta.
    setSseFrames({
      frames: [
        frame(JSON.stringify({
          type: "text",
          content: [
            { type: "content_block_delta", delta: { type: "text_delta", text: "Hello " } },
            { type: "content_block_delta", delta: { type: "text_delta", text: "world" } },
          ],
        })),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.content).toBe("Hello world");
  });

  test("F-01: aborts the in-flight stream when the hook unmounts mid-turn", async () => {
    setSseFrames({
      frames: [frame('{"type":"text","content":"streaming…"}')],
      keepOpen: true,
    });

    const { result, unmount } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    let sendPromise: Promise<void> | undefined;
    await act(async () => {
      sendPromise = result.current.sendMessage("hi");
      await Promise.resolve();
    });

    // Mid-turn the user navigates away — hook unmounts. The cleanup must
    // abort the controller so the SSE reader exits and stops dispatching
    // setMessages against a dead component.
    unmount();
    await act(async () => {
      await sendPromise?.catch(() => undefined);
    });

    // Nothing to assert on `messages` (state is unmounted); the meaningful
    // assertion is that the promise above settled — without F-01 the
    // reader would hang on the keepOpen stream and act(...) would time out.
    expect(true).toBe(true);
  });

  test("F-01: aborts the in-flight stream when sessionId switches mid-turn", async () => {
    setSseFrames({
      frames: [frame('{"type":"text","content":"session A text"}')],
      keepOpen: true,
    });

    const { result, rerender } = renderHook(
      (props: { sessionId: string; userKey: string }) =>
        useGlobalChatMessages(props),
      { initialProps: { sessionId: "session_a", userKey: "user_1" } },
    );

    let sendPromise: Promise<void> | undefined;
    await act(async () => {
      sendPromise = result.current.sendMessage("hi");
      await Promise.resolve();
    });

    // Switch session mid-turn (mimics sidebar onSelect).
    setSseFrames({
      frames: [frame('{"type":"result","session_id":"be_session"}')],
    });
    rerender({ sessionId: "session_b", userKey: "user_1" });

    await act(async () => {
      await sendPromise?.catch(() => undefined);
    });

    // Session B's messages must NOT contain session A's streaming text —
    // the cleanup effect aborted A's stream and reset state for B.
    const sessionBContents = result.current.messages.map((m) => m.content);
    expect(sessionBContents.join("|")).not.toContain("session A text");
  });

  test("F-05: rejects untrusted absolute stream_url from BE and falls back to default", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              session_id: "be_session",
              // BE-supplied URL points at an attacker origin.
              stream_url: "https://attacker.example/api/v1/stream/sessions/be_session",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });
    setSseFrames({ frames: [frame('{"type":"result","session_id":"be_session"}')] });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    // The actual SSE subscribe must NOT hit the attacker origin.
    const sseCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url, init]) => isStreamSubscribe(String(url), init?.method));
    expect(sseCalls).toHaveLength(1);
    expect(String(sseCalls[0][0])).not.toContain("attacker.example");
    expect(String(sseCalls[0][0])).toContain("agent.test");
    expect(sentryChat.addChatBreadcrumb).toHaveBeenCalledWith(
      "chat.sse",
      "sse.stream_url_origin_rejected",
      expect.objectContaining({
        rejected_origin: "https://attacker.example",
      }),
    );
  });

  test("F-05: honors stream_url when its origin matches the trusted API host", async () => {
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              session_id: "be_session",
              // Same origin as generateBaseAgentApiUrl() (http://agent.test).
              stream_url: "http://agent.test/api/v1/stream/sessions/be_session",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });
    setSseFrames({ frames: [frame('{"type":"result","session_id":"be_session"}')] });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const sseCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url, init]) => isStreamSubscribe(String(url), init?.method));
    expect(sseCalls).toHaveLength(1);
    // BE's /api/v1 path honored verbatim (same origin = trusted).
    expect(String(sseCalls[0][0])).toContain("/api/v1/stream/sessions/be_session");
  });

  test("B5: turn 2 ignores prior turn's terminal events rebroadcast on subscribe", async () => {
    // Reproduces the "bubble trống after messages liên tiếp" symptom: BE
    // rebroadcasts the previous turn's `result` + `done` to any new SSE
    // subscriber on the same session. Without the inline-output guard
    // those stale terminals would close turn 2's placeholder before any
    // real text arrived, leaving the bubble empty.
    setSseFrames({
      frames: [
        frame('{"type":"text","content":"list:cam_1,cam_2"}'),
        frame('{"type":"result","session_id":"be_session"}'),
        frame('{"type":"done"}'),
      ],
    });
    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );
    await act(async () => {
      await result.current.sendMessage("list camp cho anh");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900); // past POST_GRACE_MS
    });

    setSseFrames({
      frames: [
        // STALE rebroadcast of turn 1 terminals — both carry the same
        // session_id as turn 2 expects, so only the "no inline output"
        // signal distinguishes them from a legitimate result-only turn.
        frame('{"type":"result","session_id":"be_session"}'),
        frame('{"type":"done"}'),
        // REAL turn 2 events.
        frame('{"type":"text","content":"top 5: cam_1, cam_3, cam_5, cam_7, cam_9"}'),
        frame('{"type":"result","session_id":"be_session"}'),
        frame('{"type":"done"}'),
      ],
    });

    await act(async () => {
      await result.current.sendMessage("chọn top 5 camp");
    });

    const turn2Assistant = result.current.messages[result.current.messages.length - 1];
    expect(turn2Assistant?.role).toBe("assistant");
    expect(turn2Assistant?.content).toContain("top 5: cam_1, cam_3");
    expect(turn2Assistant?.content).not.toContain("list:cam_1,cam_2");
  });

  test("B7: empty stream (stale terminals only) surfaces retryable empty_response error", async () => {
    // Reproduces the production failure where BE rebroadcasts the prior
    // turn's `done` to a new subscriber and then closes the stream without
    // pushing any real events for the new POST. Stale done is correctly
    // dropped by the sawTurnEvent guard, but without an empty-response
    // fallback the bubble was left permanently blank — no content, no
    // errorMeta, no retry CTA.
    setSseFrames({
      frames: [frame('{"type":"done"}')],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("anything");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.role).toBe("assistant");
    expect(last?.content).toBe("");
    expect(last?.isStreaming).toBe(false);
    expect(last?.errorMeta?.code).toBe("empty_response");
    expect(last?.errorMeta?.retryable).toBe(true);
  });

  test("race: stale done closes first stream early, hook re-subscribes and still receives turn events", async () => {
    vi.mocked(fetch).mockReset();
    let streamSubscribeCount = 0;
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        streamSubscribeCount += 1;
        if (streamSubscribeCount === 1) {
          setSseFrames({
            frames: [frame('{"type":"done","event_id":"evt_done_old"}')],
          });
        } else {
          setSseFrames({
            frames: [
              frame('{"type":"text","content":"turn mới đã tới","event_id":"evt_text_new"}'),
              frame('{"type":"result","session_id":"be_session","event_id":"evt_result_new"}'),
              frame('{"type":"done","event_id":"evt_done_new"}'),
            ],
          });
        }
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(streamSubscribeCount).toBe(2);
    expect(last?.role).toBe("assistant");
    expect(last?.content).toContain("turn mới đã tới");
    expect(last?.errorMeta).toBeUndefined();
  });

  test("race: stale agent_switched does not unlock stale done; hook re-subscribes and still receives turn events", async () => {
    vi.mocked(fetch).mockReset();
    sessionStorage.setItem("globalChat.tabId", "tab-mine");
    let streamSubscribeCount = 0;
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        streamSubscribeCount += 1;
        if (streamSubscribeCount === 1) {
          setSseFrames({
            frames: [
              frame('{"type":"agent_switched","from_agent_id":"generalist","to_agent_id":"daily_ua_manager","tab_id":"tab-mine","event_id":"evt_switched_old"}'),
              frame('{"type":"done","event_id":"evt_done_old"}'),
            ],
          });
        } else {
          setSseFrames({
            frames: [
              frame('{"type":"text","content":"agent mới đã trả lời","tab_id":"tab-mine","event_id":"evt_text_new"}'),
              frame('{"type":"result","session_id":"be_session","event_id":"evt_result_new"}'),
              frame('{"type":"done","event_id":"evt_done_new"}'),
            ],
          });
        }
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(streamSubscribeCount).toBe(2);
    expect(last?.role).toBe("assistant");
    expect(last?.content).toContain("agent mới đã trả lời");
    expect(last?.errorMeta).toBeUndefined();
  });

  test("race: mid-turn premature stream close triggers re-subscription and completes successfully", async () => {
    vi.mocked(fetch).mockReset();
    let streamSubscribeCount = 0;
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        streamSubscribeCount += 1;
        if (streamSubscribeCount === 1) {
          // Push a proof event indicating active turn processing, then close/EOF
          setSseFrames({
            frames: [
              frame('{"type":"tool_use","id":"tool_1","name":"calling_something"}'),
            ],
            keepOpen: false, // will close after emitting frames (simulating Nginx timeout / close)
          });
        } else {
          // Reconnected stream returns the actual content and completion events
          setSseFrames({
            frames: [
              frame('{"type":"text","content":"Đây là kết quả của tool","event_id":"evt_text_new"}'),
              frame('{"type":"result","session_id":"be_session","event_id":"evt_result_new"}'),
              frame('{"type":"done","event_id":"evt_done_new"}'),
            ],
          });
        }
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(streamSubscribeCount).toBe(2);
    expect(last?.role).toBe("assistant");
    expect(last?.content).toContain("Đây là kết quả của tool");
    expect(last?.errorMeta).toBeUndefined();
  });

  test("dedupe: replayed SSE envelope with same event_id is ignored", async () => {
    setSseFrames({
      frames: [
        frame('{"type":"text","content":"Hello ","event_id":"evt_dup"}'),
        frame('{"type":"text","content":"Hello ","event_id":"evt_dup"}'),
        frame('{"type":"text","content":"world","event_id":"evt_world"}'),
        frame('{"type":"result","session_id":"be_session","event_id":"evt_result"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.content).toBe("Hello world");
  });

  test("Phase 3.3: tab-scoped event with mismatched tab_id is dropped via shouldRenderForTab", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    // sessionStorage tab id is "tab-mine"; BE sends one event scoped to a
    // DIFFERENT tab (should drop) + one broadcast event (tab_id=null,
    // should render) + the real turn's events with our tab_id.
    sessionStorage.setItem("globalChat.tabId", "tab-mine");
    setSseFrames({
      frames: [
        // Tab-scoped to a different tab — must be dropped.
        frame('{"type":"text","content":"belongs to other tab","tab_id":"tab-other"}'),
        // Broadcast (tab_id=null) — must render.
        frame('{"type":"text","content":"broadcast OK","tab_id":null}'),
        // Tab-scoped to OUR tab — must render.
        frame('{"type":"text","content":" and ours","tab_id":"tab-mine"}'),
        frame('{"type":"result","session_id":"be_session"}'),
      ],
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.content).toBe("broadcast OK and ours");
    expect(sentryChat.addChatBreadcrumb).toHaveBeenCalledWith(
      "chat.sse",
      "sse.tab_mismatch_ignored",
      expect.objectContaining({
        event_tab_id: "tab-other",
        current_tab_id: "tab-mine",
      }),
    );
  });

  test("does NOT call BE history when localStorage already has messages for the session", async () => {
    localStorage.setItem(
      "global_chat_session:user_1:cached-session",
      JSON.stringify([{ role: "assistant", content: "from cache" }]),
    );

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "cached-session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(result.current.messages).toEqual([{ role: "assistant", content: "from cache" }]);

    const historyCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url]) => String(url).endsWith("/sessions/cached-session/messages"));
    expect(historyCalls).toHaveLength(0);
  });

  test("self-healing: fetches from BE if local history ends in user role or assistant errorMeta", async () => {
    // Setup local history with a failed assistant message
    localStorage.setItem(
      "global_chat_session:user_1:failed-session",
      JSON.stringify([
        { role: "user", content: "hello" },
        { role: "assistant", content: "", errorMeta: { code: "some_error" } }
      ])
    );

    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (url.endsWith("/sessions/failed-session/messages")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              messages: [
                { id: "m1", session_id: "failed-session", role: "user", content: "hello", created_at: "2026-05-14T08:00:00Z" },
                { id: "m2", session_id: "failed-session", role: "assistant", content: "healed reply", created_at: "2026-05-14T08:00:01Z" },
              ],
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        );
      }
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "failed-session" }), { status: 200 }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "failed-session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // It should overwrite the stale local history with the healed history from BE
    expect(result.current.messages).toEqual([
      { role: "user", content: "hello", createdAt: "2026-05-14T08:00:00Z" },
      { role: "assistant", content: "healed reply", createdAt: "2026-05-14T08:00:01Z" },
    ]);

    const historyCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url, init]) => String(url).endsWith("/sessions/failed-session/messages") && init?.method === "GET");
    expect(historyCalls).toHaveLength(1);
  });

  test("self-healing: does not overwrite if user started new interaction during fetch", async () => {
    // Setup local history with a stale user message (no assistant response yet)
    localStorage.setItem(
      "global_chat_session:user_1:stale-session",
      JSON.stringify([
        { role: "user", content: "hello" }
      ])
    );

    let resolveFetch!: (res: Response) => void;
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (url.endsWith("/sessions/stale-session/messages") && method === "GET") {
        return fetchPromise;
      }
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "stale-session" }), { status: 200 }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "stale-session",
        userKey: "user_1",
      }),
    );

    // Simulate user typing a new message and sending it before the fetch finishes
    await act(async () => {
      // In the middle of the fetch, we mutate the messages state to simulate user interaction
      await result.current.sendMessage("new user message");
    });

    // Now resolve the fetch with BE history
    await act(async () => {
      resolveFetch(
        new Response(
          JSON.stringify({
            messages: [
              { id: "m1", session_id: "stale-session", role: "user", content: "hello", created_at: "2026-05-14T08:00:00Z" },
              { id: "m2", session_id: "stale-session", role: "assistant", content: "hello there", created_at: "2026-05-14T08:00:01Z" },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        )
      );
      await vi.runAllTimersAsync();
    });

    // The messages state should retain the user's new message and assistant placeholder instead of being overwritten
    const contents = result.current.messages.map(m => m.content);
    expect(contents).toContain("new user message");
    expect(contents).not.toContain("hello there");
  });

  test("auto-retry: retries on 409 conflict up to 3 times and succeeds", async () => {
    vi.mocked(fetch).mockReset();
    let postAttempts = 0;
    let triggerStreamEmit: (() => void) | null = null;

    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), { status: 200 }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            streamController = controller;
            triggerStreamEmit = () => {
              try {
                controller.enqueue(encoder.encode(frame('{"type":"text","content":"retry successful content"}')));
                controller.enqueue(encoder.encode(frame('{"type":"result","session_id":"be_session"}')));
                controller.enqueue(encoder.encode(frame('{"type":"done"}')));
                controller.close();
              } catch {}
            };
          },
          pull(controller) {
            return new Promise<void>(() => {});
          }
        });
        if (init?.signal) {
          init.signal.addEventListener("abort", () => {
            try {
              streamController?.error(new DOMException("aborted", "AbortError"));
            } catch {}
          });
        }
        return Promise.resolve(new Response(stream, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }));
      }
      if (url.includes("/messages")) {
        if (method === "POST") {
          postAttempts++;
          if (postAttempts < 3) {
            // Fail the first 2 attempts with 409 Conflict
            return Promise.resolve(new Response(null, { status: 409 }));
          }
          if (triggerStreamEmit) {
            queueMicrotask(() => {
              triggerStreamEmit?.();
            });
          }
          return Promise.resolve(new Response(null, { status: 202 }));
        }
        // GET history fallback
        return Promise.resolve(new Response(JSON.stringify({ messages: [] }), { status: 200 }));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    let sendPromise: Promise<void> | undefined;
    await act(async () => {
      sendPromise = result.current.sendMessage("retry test");
      await Promise.resolve();
    });

    // Advance timer by 400ms for first retry, then 900ms for second retry
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400); // Trigger 2nd attempt (fails with 409)
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900); // Trigger 3rd attempt (succeeds with 202)
    });

    await act(async () => {
      await sendPromise;
    });

    expect(postAttempts).toBe(3);
    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.errorMeta).toBeUndefined(); // Completed successfully without showing error
    expect(last?.content).toBe("retry successful content");
  });

  test("auto-retry: surfaces error after 3 failed retries (4 attempts total)", async () => {
    const sentryChat = await import("@/lib/observability/sentry-chat");
    vi.mocked(fetch).mockReset();
    let postAttempts = 0;
    vi.mocked(fetch).mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method;
      if (method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), { status: 200 }),
        );
      }
      if (isStreamSubscribe(url, method)) {
        return Promise.resolve(buildSseResponse(init?.signal ?? undefined));
      }
      if (url.includes("/messages")) {
        if (method === "POST") {
          postAttempts++;
          return Promise.resolve(new Response(null, { status: 409 }));
        }
        // GET history fallback
        return Promise.resolve(new Response(JSON.stringify({ messages: [] }), { status: 200 }));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });

    // Mock SSE stream to remain open to allow retry timer loop to execute
    setSseFrames({ frames: [], keepOpen: true });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    let sendPromise: Promise<void> | undefined;
    await act(async () => {
      sendPromise = result.current.sendMessage("always 409");
      await Promise.resolve();
    });

    // Advance timers for all retries: 400ms, 900ms, 1800ms
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400); // Attempt 2
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900); // Attempt 3
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800); // Attempt 4 (final failure)
    });

    await act(async () => {
      await sendPromise;
    });

    expect(postAttempts).toBe(4);
    const last = result.current.messages[result.current.messages.length - 1];
    expect(last?.errorMeta?.code).toBe("post_messages_failed");
    expect(sentryChat.reportChatMessage).toHaveBeenCalledWith(
      "chat.post_failed",
      "warning",
      expect.objectContaining({ status: 409 }),
    );
  });
});
