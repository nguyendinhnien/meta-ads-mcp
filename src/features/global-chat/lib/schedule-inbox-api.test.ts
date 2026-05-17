import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchScheduleInboxMessages } from "./schedule-inbox-api";

const fetchMock = vi.fn();
const originalBaseUrl = process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API;

beforeEach(() => {
  process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API = "https://api.test";
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API = originalBaseUrl;
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("fetchScheduleInboxMessages", () => {
  it("calls GET /sessions/{id}/messages with limit and returns raw messages", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        messages: [
          {
            message_id: "m1",
            role: "system",
            content: "trigger",
            metadata: { scheduled_run: { kind: "trigger" } },
            created_at: "2026-05-17T08:00:00Z",
          },
          {
            message_id: "m2",
            role: "assistant",
            content: "result",
            metadata: { agent_id: "daily_ua_manager" },
            created_at: "2026-05-17T08:00:01Z",
          },
        ],
        next_cursor: null,
        has_more: false,
      }),
    });

    const result = await fetchScheduleInboxMessages("inbox_1", { limit: 50 });

    expect(result.status).toBe("ok");
    expect(result.messages).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://api.test/api/v2/sessions/inbox_1/messages?limit=50",
    );
    expect(fetchMock.mock.calls[0][1].method).toBe("GET");
  });

  it("returns session_not_found state on 404", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });

    const result = await fetchScheduleInboxMessages("missing");

    expect(result).toEqual({
      status: "session_not_found",
      messages: [],
      next_cursor: null,
      has_more: false,
    });
  });
});
