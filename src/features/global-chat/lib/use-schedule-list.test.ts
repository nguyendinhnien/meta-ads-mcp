import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useScheduleList } from "./use-schedule-list";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const sampleOut = {
  id: "s1",
  user_id: "alice",
  agent_id: "daily_ua_manager",
  name: "Brief",
  description: null,
  active: true,
  prompt: "x",
  scope: {
    workspace_code: "ws",
    ad_account_id: "act",
    game_name: null,
    campaign_ids: [],
    metric_window: { preset: "yesterday", timezone: "UTC" },
  },
  frequency: "daily",
  run_time: "09:00",
  timezone: "UTC",
  created_at: "2026-05-10T00:00:00Z",
  updated_at: "2026-05-10T00:00:00Z",
  last_run_at: null,
  next_run_at: "2026-05-11T02:00:00Z",
  inbox_session_id: null,
};

describe("useScheduleList", () => {
  it("loads list on mount", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [sampleOut] }),
    });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].id).toBe("s1");
    expect(result.current.error).toBeNull();
  });

  it("handles 404 as empty list", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toMatch(/Endpoint/);
  });

  it("surfaces 500 error", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.error).toMatch(/500/));
    expect(result.current.items).toEqual([]);
  });

  it("reload triggers re-fetch", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    act(() => result.current.reload());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
