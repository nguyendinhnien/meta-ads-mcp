import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useAutoSessionFlags,
  SEEN_STORAGE_KEY,
  SEEN_CAP,
} from "./use-auto-session-flags";

const useScheduleListMock = vi.fn();
vi.mock("./use-schedule-list", () => ({
  useScheduleList: () => useScheduleListMock(),
}));

function makeSchedule(id: string, sessionId: string | null) {
  return {
    id,
    inboxSessionId: sessionId,
  } as unknown as { id: string; inboxSessionId: string | null };
}

beforeEach(() => {
  useScheduleListMock.mockReset();
  localStorage.clear();
});
afterEach(() => localStorage.clear());

describe("useAutoSessionFlags", () => {
  it("flags inbox_session_id from schedules as auto, all unread when storage empty", () => {
    useScheduleListMock.mockReturnValue({
      items: [
        makeSchedule("s1", "sess_a"),
        makeSchedule("s2", "sess_b"),
        makeSchedule("s3", null),
      ],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    expect(result.current.autoSessionIds.has("sess_a")).toBe(true);
    expect(result.current.autoSessionIds.has("sess_b")).toBe(true);
    expect(result.current.autoSessionIds.has("nope")).toBe(false);
    expect(result.current.unreadAutoIds.has("sess_a")).toBe(true);
    expect(result.current.unreadAutoIds.has("sess_b")).toBe(true);
  });

  it("markRead persists and removes from unread set", () => {
    useScheduleListMock.mockReturnValue({
      items: [makeSchedule("s1", "sess_a")],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    expect(result.current.unreadAutoIds.has("sess_a")).toBe(true);
    act(() => result.current.markRead("sess_a"));
    expect(result.current.unreadAutoIds.has("sess_a")).toBe(false);
    const stored = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) ?? "{}");
    expect(stored.ids).toContain("sess_a");
  });

  it("caps stored ids at SEEN_CAP (drop oldest)", () => {
    useScheduleListMock.mockReturnValue({
      items: [],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    act(() => {
      for (let i = 0; i < SEEN_CAP + 5; i++) {
        result.current.markRead(`s_${i}`);
      }
    });
    const stored = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) ?? "{}");
    expect(stored.ids.length).toBe(SEEN_CAP);
    expect(stored.ids).not.toContain("s_0");
    expect(stored.ids).toContain(`s_${SEEN_CAP + 4}`);
  });

  it("schedule with null inbox_session_id is not flagged", () => {
    useScheduleListMock.mockReturnValue({
      items: [makeSchedule("s1", null)],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    expect(result.current.autoSessionIds.size).toBe(0);
  });
});
