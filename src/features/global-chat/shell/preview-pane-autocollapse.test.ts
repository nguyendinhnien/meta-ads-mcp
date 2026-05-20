import { describe, expect, it } from "vitest";
import {
  derivePreviewAutoAction,
  PREVIEW_AUTO_COLLAPSE_WIDTH,
  PREVIEW_AUTO_EXPAND_WIDTH,
  shouldResetManualPreviewOverride,
} from "./preview-pane-autocollapse";

describe("derivePreviewAutoAction", () => {
  it("collapses when width is below collapse threshold and preview is open", () => {
    expect(
      derivePreviewAutoAction({
        containerWidth: PREVIEW_AUTO_COLLAPSE_WIDTH - 10,
        isMobile: false,
        isPreviewCollapsed: false,
        autoCollapsedByWidth: false,
        manualExpandedOverride: false,
      }),
    ).toBe("collapse");
  });

  it("does not auto-collapse when user manually reopened preview", () => {
    expect(
      derivePreviewAutoAction({
        containerWidth: PREVIEW_AUTO_COLLAPSE_WIDTH - 20,
        isMobile: false,
        isPreviewCollapsed: false,
        autoCollapsedByWidth: false,
        manualExpandedOverride: true,
      }),
    ).toBe("none");
  });

  it("does not auto-expand unless preview was auto-collapsed before", () => {
    expect(
      derivePreviewAutoAction({
        containerWidth: PREVIEW_AUTO_EXPAND_WIDTH + 20,
        isMobile: false,
        isPreviewCollapsed: true,
        autoCollapsedByWidth: false,
        manualExpandedOverride: false,
      }),
    ).toBe("none");
  });

  it("re-expands after width recovers when panel was auto-collapsed", () => {
    expect(
      derivePreviewAutoAction({
        containerWidth: PREVIEW_AUTO_EXPAND_WIDTH + 1,
        isMobile: false,
        isPreviewCollapsed: true,
        autoCollapsedByWidth: true,
        manualExpandedOverride: false,
      }),
    ).toBe("expand");
  });

  it("keeps panel stable between hysteresis bounds", () => {
    expect(
      derivePreviewAutoAction({
        containerWidth: Math.round((PREVIEW_AUTO_COLLAPSE_WIDTH + PREVIEW_AUTO_EXPAND_WIDTH) / 2),
        isMobile: false,
        isPreviewCollapsed: false,
        autoCollapsedByWidth: false,
        manualExpandedOverride: false,
      }),
    ).toBe("none");
  });

  it("disables auto behavior on mobile", () => {
    expect(
      derivePreviewAutoAction({
        containerWidth: PREVIEW_AUTO_COLLAPSE_WIDTH - 200,
        isMobile: true,
        isPreviewCollapsed: false,
        autoCollapsedByWidth: false,
        manualExpandedOverride: false,
      }),
    ).toBe("none");
  });
});

describe("shouldResetManualPreviewOverride", () => {
  it("resets manual override once width reaches expand threshold", () => {
    expect(shouldResetManualPreviewOverride(PREVIEW_AUTO_EXPAND_WIDTH)).toBe(true);
    expect(shouldResetManualPreviewOverride(PREVIEW_AUTO_EXPAND_WIDTH - 1)).toBe(false);
  });
});
