import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { useAgentChat } from "./use-agent-chat";

let searchParams = new URLSearchParams();
let mockKeys: Record<string, any>;

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: mockKeys,
  }),
}));

vi.mock("@/lib/api", () => ({
  getListAssetsApi: vi.fn().mockResolvedValue({ data: { records: [] } }),
}));

vi.mock("@/lib/utils", () => ({
  getAuthToken: () => "test-token",
}));

function streamResponse() {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: {"type":"result"}\n\n'));
      controller.close();
    },
  });
  return new Response(stream, { status: 200 });
}

describe("useAgentChat", () => {
  beforeEach(() => {
    localStorage.clear();
    searchParams = new URLSearchParams();
    mockKeys = {
      workspace: {
        workspaceCode: "workspace_default",
        manageAdAccounts: [{ id: "act_default", name: "Default Account", type: "facebook" }],
      },
      games: [],
      apps: [],
      pages: [],
      countries: [],
      limits: [],
    };
    process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API = "http://localhost:8000";
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(streamResponse());
  });

  test("falls back to workspace managed ad account when URL adAccountId is empty", async () => {
    searchParams = new URLSearchParams("workspaceCode=workspace_url&adAccountId=");

    const { result } = renderHook(() =>
      useAgentChat({
        sessionId: "session_1",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    const [, init] = vi.mocked(fetch).mock.calls[0];
    const body = JSON.parse(init?.body as string);

    expect(body.workspace_code).toBe("workspace_url");
    expect(body.ad_account_id).toBe("act_default");
  });

  test("does not call agent API when neither URL nor workspace has an ad account", async () => {
    searchParams = new URLSearchParams("workspaceCode=workspace_url&adAccountId=");
    mockKeys = {
      ...mockKeys,
      workspace: {
        workspaceCode: "workspace_default",
        manageAdAccounts: [],
      },
    };

    const { result } = renderHook(() =>
      useAgentChat({
        sessionId: "session_2",
      }),
    );

    await act(async () => {
      await result.current.sendMessage("Tạo campaign giúp anh");
    });

    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.messages.at(-1)?.content).toContain("Composer cần workspace và ad account hợp lệ");
  });
});
