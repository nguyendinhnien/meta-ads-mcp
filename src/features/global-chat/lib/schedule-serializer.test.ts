import { describe, it, expect } from "vitest";
import {
  toBackendCreate,
  fromBackendOut,
  formatScheduleLocal,
  formatRelative,
  isValidIanaTimezone,
} from "./schedule-serializer";
import type { ScheduleCreate, ScheduleOut } from "@/lib/types/schedule";

const baseCreate: ScheduleCreate = {
  agent_id: "daily_ua_manager",
  name: "Brief sáng",
  description: "",
  active: true,
  prompt: "Brief content",
  scope: {
    workspace_code: "ws_a",
    ad_account_id: "act_1",
    game_name: "g1",
    campaign_ids: [],
    metric_window: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  frequency: "daily",
  run_time: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
};

describe("schedule-serializer", () => {
  it("toBackendCreate passes through valid HH:mm run_time", () => {
    const body = toBackendCreate(baseCreate);
    expect(body.run_time).toBe("09:00");
  });

  it("toBackendCreate rejects offset-style timezone like +07:00", () => {
    expect(() => toBackendCreate({ ...baseCreate, timezone: "+07:00" })).toThrow(
      /IANA/,
    );
  });

  it("toBackendCreate accepts UTC", () => {
    const body = toBackendCreate({ ...baseCreate, timezone: "UTC" });
    expect(body.timezone).toBe("UTC");
  });

  it("isValidIanaTimezone accepts IANA names + UTC, rejects offset", () => {
    expect(isValidIanaTimezone("Asia/Ho_Chi_Minh")).toBe(true);
    expect(isValidIanaTimezone("UTC")).toBe(true);
    expect(isValidIanaTimezone("+07:00")).toBe(false);
    expect(isValidIanaTimezone("")).toBe(false);
  });

  it("fromBackendOut parses ISO timestamps to Date | null", () => {
    const out: ScheduleOut = {
      id: "abc",
      user_id: "alice",
      agent_id: "daily_ua_manager",
      name: "x",
      description: null,
      active: true,
      prompt: "Hello",
      scope: baseCreate.scope,
      frequency: "daily",
      run_time: "09:00",
      timezone: "Asia/Ho_Chi_Minh",
      created_at: "2026-05-10T10:00:00Z",
      updated_at: "2026-05-10T10:00:00Z",
      last_run_at: null,
      next_run_at: "2026-05-11T02:00:00Z",
      inbox_session_id: null,
    };
    const desc = fromBackendOut(out);
    expect(desc.id).toBe("abc");
    expect(desc.prompt).toBe("Hello");
    expect(desc.lastRunAt).toBeNull();
    expect(desc.nextRunAt).toBeInstanceOf(Date);
    expect(desc.scope.workspaceCode).toBe("ws_a");
  });

  it("fromBackendOut treats legacy timestamps without timezone as UTC", () => {
    const out: ScheduleOut = {
      id: "abc",
      user_id: "alice",
      agent_id: "daily_ua_manager",
      name: "x",
      description: null,
      active: true,
      prompt: "Hello",
      scope: baseCreate.scope,
      frequency: "daily",
      run_time: "09:00",
      timezone: "Asia/Ho_Chi_Minh",
      created_at: "2026-05-10T10:00:00",
      updated_at: "2026-05-10T10:00:00",
      last_run_at: "2026-05-10T02:00:00",
      next_run_at: "2026-05-11T02:00:00",
      inbox_session_id: null,
    };
    const desc = fromBackendOut(out);
    expect(desc.lastRunAt?.toISOString()).toBe("2026-05-10T02:00:00.000Z");
    expect(desc.nextRunAt.toISOString()).toBe("2026-05-11T02:00:00.000Z");
  });

  it("formatScheduleLocal renders the selected schedule timezone", () => {
    const date = new Date("2026-05-11T02:00:00Z");
    expect(formatScheduleLocal(date, "Asia/Ho_Chi_Minh")).toBe(
      "11/05/2026 09:00 Asia/Ho_Chi_Minh",
    );
  });

  it("formatRelative renders past times with 'ago'", () => {
    const past = new Date(Date.now() - 14 * 3600 * 1000);
    expect(formatRelative(past)).toMatch(/ago/);
  });

  it("formatRelative renders future times with 'in '", () => {
    const future = new Date(Date.now() + 3 * 3600 * 1000);
    expect(formatRelative(future)).toMatch(/^in /);
  });

  it("formatRelative returns '—' for null", () => {
    expect(formatRelative(null)).toBe("—");
  });
});
