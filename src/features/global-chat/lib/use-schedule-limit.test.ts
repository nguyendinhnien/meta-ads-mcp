import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleLimit } from "./use-schedule-limit";

const useKeysMock = vi.fn();
vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => useKeysMock(),
}));

beforeEach(() => useKeysMock.mockReset());

describe("useScheduleLimit", () => {
  it("admin (permission.admin === 1) → limit 5", () => {
    useKeysMock.mockReturnValue({ keys: { userInfo: { permission: { admin: 1 } } } });
    const { result } = renderHook(() => useScheduleLimit(0));
    expect(result.current.limit).toBe(5);
    expect(result.current.isAdmin).toBe(true);
    expect(result.current.atLimit).toBe(false);
  });

  it("non-admin → limit 1", () => {
    useKeysMock.mockReturnValue({ keys: { userInfo: { permission: { admin: 0 } } } });
    const { result } = renderHook(() => useScheduleLimit(0));
    expect(result.current.limit).toBe(1);
    expect(result.current.isAdmin).toBe(false);
  });

  it("atLimit when count >= limit", () => {
    useKeysMock.mockReturnValue({ keys: { userInfo: { permission: { admin: 0 } } } });
    const { result } = renderHook(() => useScheduleLimit(1));
    expect(result.current.atLimit).toBe(true);
  });

  it("missing keys.userInfo → treats as non-admin", () => {
    useKeysMock.mockReturnValue({ keys: {} });
    const { result } = renderHook(() => useScheduleLimit(0));
    expect(result.current.limit).toBe(1);
    expect(result.current.isAdmin).toBe(false);
  });
});
