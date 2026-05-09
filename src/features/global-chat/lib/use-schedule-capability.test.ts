import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleCapability } from "./use-schedule-capability";

const ENV_KEY = "NEXT_PUBLIC_SCHEDULE_ENABLED";

describe("useScheduleCapability", () => {
  let original: string | undefined;

  beforeEach(() => {
    original = process.env[ENV_KEY];
  });

  afterEach(() => {
    if (original === undefined) delete process.env[ENV_KEY];
    else process.env[ENV_KEY] = original;
  });

  it("returns enabled=false when env var unset", () => {
    delete process.env[ENV_KEY];
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });

  it("returns enabled=true when env var = 'true'", () => {
    process.env[ENV_KEY] = "true";
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(true);
  });

  it("returns enabled=false when env var = 'false'", () => {
    process.env[ENV_KEY] = "false";
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });

  it("returns enabled=false when env var = '1'", () => {
    process.env[ENV_KEY] = "1";
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });
});
