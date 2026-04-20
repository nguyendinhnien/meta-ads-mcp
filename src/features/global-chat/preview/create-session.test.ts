import { describe, it, expect, vi, afterEach } from "vitest";
import { createChatSession } from "./create-session";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("createChatSession", () => {
  it("POSTs workspace + ad_account with bearer token and returns session payload", async () => {
    const fakeResponse = {
      session_id: "sess_abc123",
      title: "workspace · account · Draft",
      status: "active",
      stream_url: "/api/v1/stream/sessions/sess_abc123",
      created_at: "2026-04-19T08:00:00Z",
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => fakeResponse,
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createChatSession(
      { workspace_code: "ws_1", ad_account_id: "act_1" },
      { accessToken: "jwt-x", baseUrl: "http://api.test" },
    );

    expect(result).toEqual(fakeResponse);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/api/v1/sessions");
    expect((init as RequestInit).method).toBe("POST");
    expect(((init as RequestInit).headers as Record<string, string>).Authorization).toBe("Bearer jwt-x");
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({
      workspace_code: "ws_1",
      ad_account_id: "act_1",
    });
  });

  it("throws with status + body on non-ok response", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      text: async () => "auth failed",
    }) as unknown as typeof fetch;

    await expect(
      createChatSession({ workspace_code: "ws_1", ad_account_id: "act_1" }, { baseUrl: "http://api.test" }),
    ).rejects.toThrow(/401.*auth failed/);
  });
});
