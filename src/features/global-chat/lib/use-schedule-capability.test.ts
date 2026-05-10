import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleCapability } from "./use-schedule-capability";

describe("useScheduleCapability", () => {
  it("returns enabled=false by default (BE Schedule CRUD pending)", () => {
    // Hardcoded constant — flip when BE ships /v1/schedules. Test
    // locks the default-off contract so a stray flip in code review
    // doesn't accidentally enable a non-functional submit button.
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });
});
