import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleCapability } from "./use-schedule-capability";

describe("useScheduleCapability", () => {
  it("returns enabled=true (BE-04 shipped 2026-05-10)", () => {
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(true);
  });
});
