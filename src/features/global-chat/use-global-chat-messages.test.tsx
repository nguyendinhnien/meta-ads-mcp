import { act, renderHook } from "@testing-library/react";
import type { MutableRefObject } from "react";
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
const fetchEventSourceMock = vi.hoisted(() => vi.fn());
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
    gameSlug: null,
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

vi.mock("@microsoft/fetch-event-source", () => ({
  fetchEventSource: fetchEventSourceMock,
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
    v2ScopeMock.selectedWorkspaceCode = "workspace_1";
    v2ScopeMock.selectedAdAccountId = "act_1";
    searchParams = new URLSearchParams("workspaceCode=workspace_1&adAccountId=act_1");
    getListAssetsApiMock.mockResolvedValue({ data: { records: [] } });
    fetchEventSourceMock.mockImplementation(async (_input, init) => {
      await init?.onopen?.(
        new Response(null, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      );
      init?.onmessage?.({
        id: "",
        event: "",
        data: '{"type":"result","session_id":"be_session"}',
      });
    });
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      if (init?.method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("delays clarification responses before posting to the existing BE session", async () => {
    const externalAgentSessionIdRef = {
      current: "be_session",
    } as MutableRefObject<string | null>;
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
        externalAgentSessionIdRef,
      }),
    );
    externalAgentSessionIdRef.current = "be_session";

    act(() => {
      result.current.sendClarificationResponse("req_choice", "Facebook", {
        kind: "choice",
        choice_ids: ["facebook"],
      });
    });

    expect(fetch).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(399);
    });
    expect(fetch).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetchEventSourceMock).toHaveBeenCalledTimes(1);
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
    expect(body).toMatchObject({
      session_id: "ui_session",
      workspace_code: "workspace_1",
      ad_account_id: "act_1",
    });
  });

  test("subscribes to SSE with fetch-event-source so auth headers reach BE", async () => {
    const { result } = renderHook(() =>
      useGlobalChatMessages({
        sessionId: "ui_session",
        userKey: "user_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    expect(fetchEventSourceMock).toHaveBeenCalledTimes(1);
    const [subscribeUrl, subscribeInit] = fetchEventSourceMock.mock.calls[0];
    expect(String(subscribeUrl)).toContain("/stream/sessions/be_session");
    expect(subscribeInit).toMatchObject({ method: "GET" });
    // A6 — the custom fetch wrapper re-reads getAuthToken() per attempt and
    // sets the header inside the request, so it's not on the init object.
    expect(typeof subscribeInit?.fetch).toBe("function");

    const postCall = vi
      .mocked(fetch)
      .mock.calls.find(
        ([url, init]) =>
          String(url).includes("/stream/sessions/be_session/messages") && init?.method === "POST",
      );
    expect(postCall).toBeTruthy();
  });

  test("renders assistant content when BE emits assistant_text event", async () => {
    fetchEventSourceMock.mockImplementationOnce(async (_input, init) => {
      await init?.onopen?.(
        new Response(null, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      );
      init?.onmessage?.({
        id: "",
        event: "",
        data: '{"type":"assistant_text","content":"Daily review summary"}',
      });
      init?.onmessage?.({
        id: "",
        event: "",
        data: '{"type":"result","session_id":"be_session"}',
      });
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
      if (init?.method === "POST" && url.endsWith("/sessions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ session_id: "be_session" }), { status: 200 }),
        );
      }
      if (url.includes("/messages")) {
        return Promise.resolve(new Response(null, { status: 503 }));
      }
      return Promise.resolve(new Response(null, { status: 202 }));
    });
    // SSE closes immediately on abort — emit nothing, let POST failure drive
    // the abort path.
    fetchEventSourceMock.mockImplementationOnce(async (_input, init) => {
      await init?.onopen?.(new Response(null, { status: 200 }));
      // Wait until controller aborts (which the post-failure path triggers).
      await new Promise<void>((resolve) => {
        const signal = init?.signal as AbortSignal | undefined;
        if (!signal) return resolve();
        if (signal.aborted) return resolve();
        signal.addEventListener("abort", () => resolve(), { once: true });
      });
      throw new DOMException("aborted", "AbortError");
    });

    const { result } = renderHook(() =>
      useGlobalChatMessages({ sessionId: "ui_session", userKey: "user_1" }),
    );

    await act(async () => {
      await result.current.sendMessage("ping");
    });

    const last = result.current.messages[result.current.messages.length - 1];
    // We never replace the bubble with a raw "Failed to fetch" — anything
    // surfaced must be tagged with an errorMeta and stop the streaming
    // indicator so the user can retry.
    expect(last?.errorMeta).toBeTruthy();
    expect(last?.isStreaming).toBe(false);
    expect(sentryChat.reportChatMessage).toHaveBeenCalledWith(
      "chat.post_failed",
      "warning",
      expect.objectContaining({ status: 503 }),
    );
  });

  test("trusts BE finalized flag to replace the streaming buffer", async () => {
    fetchEventSourceMock.mockImplementationOnce(async (_input, init) => {
      await init?.onopen?.(new Response(null, { status: 200 }));
      init?.onmessage?.({ id: "", event: "", data: '{"type":"text","content":"Hello"}' });
      init?.onmessage?.({ id: "", event: "", data: '{"type":"text","content":" world"}' });
      init?.onmessage?.({
        id: "",
        event: "",
        data: '{"type":"text","content":"Hello world!","finalized":true}',
      });
      init?.onmessage?.({ id: "", event: "", data: '{"type":"result","session_id":"be_session"}' });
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
    fetchEventSourceMock.mockImplementationOnce(async (_input, init) => {
      await init?.onopen?.(new Response(null, { status: 200 }));
      init?.onmessage?.({ id: "", event: "", data: '{"type":"text","content":"Em đang phân tích"}' });
      throw new TypeError("Failed to fetch");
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
    fetchEventSourceMock.mockImplementationOnce(async (_input, init) => {
      await init?.onopen?.(
        new Response(null, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      );
      init?.onmessage?.({
        id: "",
        event: "",
        data: JSON.stringify({
          type: "result",
          session_id: "be_session",
          output: '"**Scope:** tongits\\\\n- Spend: **$100**"',
        }),
      });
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
    fetchEventSourceMock.mockImplementationOnce(async (_input, init) => {
      await init?.onopen?.(new Response(null, { status: 200 }));
      init?.onmessage?.({ id: "", event: "", data: '{"type":"presence","status":"thinking"}' });
      await new Promise<void>((resolve) => {
        const signal = init?.signal as AbortSignal | undefined;
        if (!signal) return resolve();
        if (signal.aborted) return resolve();
        signal.addEventListener("abort", () => resolve(), { once: true });
      });
      throw new DOMException("aborted", "AbortError");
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
    expect(fetchEventSourceMock).toHaveBeenCalledTimes(1);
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
      { role: "user", content: "ping" },
      { role: "assistant", content: "pong" },
    ]);

    const historyCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url]) => String(url).endsWith("/sessions/inbox-abc/messages"));
    expect(historyCalls).toHaveLength(1);
  });

  test("does NOT call BE history when localStorage already has messages for the session", async () => {
    localStorage.setItem(
      "global_chat_session:user_1:cached-session",
      JSON.stringify([{ role: "user", content: "from cache" }]),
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

    expect(result.current.messages).toEqual([{ role: "user", content: "from cache" }]);

    const historyCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([url]) => String(url).endsWith("/sessions/cached-session/messages"));
    expect(historyCalls).toHaveLength(0);
  });
});
