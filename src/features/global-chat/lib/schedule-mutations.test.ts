import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createScheduleRequest,
  deleteScheduleRequest,
  patchScheduleRequest,
  runNowScheduleRequest,
} from "./schedule-mutations";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const create = {
  agent_id: "daily_ua_manager" as const,
  name: "x",
  active: true,
  prompt: "Test prompt",
  scope: {
    workspace_code: "ws",
    ad_account_id: "act",
    game_name: null,
    campaign_ids: [],
    metric_window: { preset: "yesterday" as const, timezone: "UTC" },
  },
  frequency: "daily" as const,
  run_time: "09:00",
  timezone: "UTC",
};

describe("schedule-mutations", () => {
  it("createScheduleRequest POSTs and returns parsed body", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "sched_1", agent_id: "daily_ua_manager" }),
    });
    const out = await createScheduleRequest(create);
    expect(out.id).toBe("sched_1");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/agent\/schedules$/);
    expect(init.method).toBe("POST");
  });

  it("createScheduleRequest throws with status 422", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ detail: [{ loc: ["body", "run_time"], msg: "bad" }] }),
    });
    await expect(createScheduleRequest(create)).rejects.toThrow(/422/);
  });

  it("patchScheduleRequest sends partial body", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: "sched_1", active: false }),
    });
    await patchScheduleRequest("sched_1", { active: false });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body as string)).toEqual({ active: false });
  });

  it("deleteScheduleRequest accepts 204", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204 });
    await expect(deleteScheduleRequest("sched_1")).resolves.toBeUndefined();
  });

  it("deleteScheduleRequest treats 404 as throw", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });
    await expect(deleteScheduleRequest("sched_1")).rejects.toThrow(/404/);
  });

  it("runNowScheduleRequest POSTs to /run-now and returns body", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        fired: true,
        schedule: { id: "sched_1", agent_id: "daily_ua_manager" },
      }),
    });

    const out = await runNowScheduleRequest("sched_1");
    expect(out.fired).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/agent\/schedules\/sched_1\/run-now$/);
    expect(init.method).toBe("POST");
  });

  it("runNowScheduleRequest maps 404 to schedule_not_found", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ detail: "schedule_not_found" }),
    });

    await expect(runNowScheduleRequest("sched_404")).rejects.toThrow(
      /schedule_not_found/,
    );
  });
});
