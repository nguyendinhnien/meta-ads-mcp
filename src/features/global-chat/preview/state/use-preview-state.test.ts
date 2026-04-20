import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePreviewState } from "./use-preview-state";
import type { CampaignManagePreviewPayload } from "../../global-chat-contract";

function makeBundle(overrides: Partial<CampaignManagePreviewPayload> = {}): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "prv_1",
    preview_state: "proposed",
    revision: 0,
    artifact_kind: "edit_preview",
    parent_preview_id: null,
    agent_intent: { summary: "s", assumptions: [], source: "source_campaign" },
    editable_fields: {},
    ...overrides,
  };
}

describe("usePreviewState", () => {
  it("initial state mirrors payload.preview_state", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    expect(result.current.state).toBe("proposed");
    expect(result.current.revision).toBe(0);
  });

  it("field_edit dispatches to editing, tracks dirty patch", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => {
      result.current.editField("campaigns[0].daily_budget", 50, 75);
    });
    expect(result.current.state).toBe("editing");
    expect(result.current.dirtyPatches["campaigns[0].daily_budget"]).toEqual({ old: 50, new: 75 });
  });

  it("resetField clears path + returns to proposed when no other dirty", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => result.current.editField("campaigns[0].daily_budget", 50, 75));
    act(() => result.current.resetField("campaigns[0].daily_budget"));
    expect(result.current.state).toBe("proposed");
    expect(result.current.dirtyPatches["campaigns[0].daily_budget"]).toBeUndefined();
  });

  it("resetAll clears all patches + returns to proposed", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => {
      result.current.editField("a.budget", 50, 75);
      result.current.editField("a.status", "ACTIVE", "PAUSED");
    });
    act(() => result.current.resetAll());
    expect(result.current.state).toBe("proposed");
    expect(Object.keys(result.current.dirtyPatches)).toHaveLength(0);
  });

  it("markValidated bumps revision + clears dirty", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => result.current.editField("a.budget", 50, 75));
    act(() => result.current.markValidated());
    expect(result.current.state).toBe("validated");
    expect(result.current.revision).toBe(1);
    expect(Object.keys(result.current.dirtyPatches)).toHaveLength(0);
  });

  it("markFieldErrors keeps editing + populates errors", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => result.current.editField("a.name", "", "bad"));
    act(() => result.current.markFieldErrors({ "a.name": "format invalid" }));
    expect(result.current.state).toBe("editing");
    expect(result.current.fieldErrors["a.name"]).toBe("format invalid");
  });

  it("when payload.preview_state is undefined, hook defaults to 'proposed'", () => {
    const { result } = renderHook(() => usePreviewState({ ...makeBundle(), preview_state: undefined }));
    expect(result.current.state).toBe("proposed");
  });
});
