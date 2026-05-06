import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDataGap } from "./use-data-gap";
import type { DecisionEvent } from "@/lib/types/decision-event";

function evt(overrides: Partial<DecisionEvent> = {}): DecisionEvent {
  return {
    id: "evt_1",
    data_gap_classification: "degrading",
    data_gap_missing_fields: ["target_markets", "ltv_currency"],
    reasoning_trace: { weight_source: "hardcoded" },
    app_code: "app_01",
    ...overrides,
  };
}

describe("useDataGap", () => {
  it("returns null-safe defaults when decisionEvent is null", () => {
    const { result } = renderHook(() => useDataGap(null));
    expect(result.current.classification).toBe("none");
    expect(result.current.missingFields).toEqual([]);
    expect(result.current.weightSource).toBeUndefined();
    expect(result.current.appCode).toBeUndefined();
    expect(result.current.isModalOpen).toBe(false);
  });

  it("derives classification + missingFields from decisionEvent", () => {
    const { result } = renderHook(() => useDataGap(evt()));
    expect(result.current.classification).toBe("degrading");
    expect(result.current.missingFields).toEqual(["target_markets", "ltv_currency"]);
    expect(result.current.weightSource).toBe("hardcoded");
    expect(result.current.appCode).toBe("app_01");
  });

  it("openModal toggles isModalOpen → true", () => {
    const { result } = renderHook(() => useDataGap(evt()));
    expect(result.current.isModalOpen).toBe(false);
    act(() => result.current.openModal());
    expect(result.current.isModalOpen).toBe(true);
  });

  it("closeModal toggles isModalOpen → false after open", () => {
    const { result } = renderHook(() => useDataGap(evt()));
    act(() => result.current.openModal());
    expect(result.current.isModalOpen).toBe(true);
    act(() => result.current.closeModal());
    expect(result.current.isModalOpen).toBe(false);
  });

  it("memoizes derived values across rerenders with same event ref", () => {
    const sameEvent = evt();
    const { result, rerender } = renderHook(({ e }) => useDataGap(e), {
      initialProps: { e: sameEvent },
    });
    const firstFields = result.current.missingFields;
    rerender({ e: sameEvent });
    expect(result.current.missingFields).toBe(firstFields);
  });

  it("handles null reasoning_trace gracefully", () => {
    const { result } = renderHook(() =>
      useDataGap(evt({ reasoning_trace: null })),
    );
    expect(result.current.weightSource).toBeUndefined();
  });

  it("handles missing reasoning_trace.weight_source", () => {
    const { result } = renderHook(() =>
      useDataGap(evt({ reasoning_trace: {} })),
    );
    expect(result.current.weightSource).toBeUndefined();
  });
});
