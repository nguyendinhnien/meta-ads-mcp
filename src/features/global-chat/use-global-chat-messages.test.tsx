import { act, renderHook } from "@testing-library/react";
import type { MutableRefObject } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { useGlobalChatMessages } from "./use-global-chat-messages";

let searchParams = new URLSearchParams();
const globalChatMock = vi.hoisted(() => ({
  setActivePreviewId: vi.fn(),
  setClarificationRequest: vi.fn(),
  recordClarificationAnswers: vi.fn(),
  setComposerRedirect: vi.fn(),
}));
const fetchEventSourceMock = vi.hoisted(() => vi.fn());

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
  getListAssetsApi: vi.fn().mockResolvedValue({ data: { records: [] } }),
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
  useKeys: () => ({
    keys: {
      workspace: {
        workspaceCode: "workspace_1",
        manageAdAccounts: [{ id: "act_1", name: "Account 1", type: "facebook" }],
      },
      limits: [],
    },
  }),
}));

vi.mock("./GlobalChatContext", () => ({
  useGlobalChat: () => ({
    ...globalChatMock,
    clarificationRequest: null,
  }),
}));

vi.mock("./lib/use-agent-scope", () => ({
  useAgentScope: () => ({
    scope: {
      activeAgentId: "generalist",
      workspaceCode: null,
      gameSlug: null,
      adAccountIds: [],
      campaignIds: [],
      metricWindow: { preset: "last_7d" },
    },
    clearAgent: vi.fn(),
  }),
}));

vi.mock("./lib/use-model-settings", () => ({
  useModelSettings: () => ({
    settings: {
      model: "claude-sonnet-4-6",
      thinking: false,
      plan: false,
    },
  }),
}));

describe("useGlobalChatMessages", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    searchParams = new URLSearchParams("workspaceCode=workspace_1&adAccountId=act_1");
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
});
