export const PREVIEW_AUTO_COLLAPSE_WIDTH = 1180;
export const PREVIEW_AUTO_EXPAND_WIDTH = 1280;

export type PreviewAutoAction = "collapse" | "expand" | "none";

export interface PreviewAutoActionInput {
  containerWidth: number;
  isMobile: boolean;
  isPreviewCollapsed: boolean;
  autoCollapsedByWidth: boolean;
  manualExpandedOverride: boolean;
}

export function derivePreviewAutoAction({
  containerWidth,
  isMobile,
  isPreviewCollapsed,
  autoCollapsedByWidth,
  manualExpandedOverride,
}: PreviewAutoActionInput): PreviewAutoAction {
  if (isMobile || containerWidth <= 0) return "none";

  if (containerWidth >= PREVIEW_AUTO_EXPAND_WIDTH) {
    return autoCollapsedByWidth && isPreviewCollapsed ? "expand" : "none";
  }

  if (containerWidth <= PREVIEW_AUTO_COLLAPSE_WIDTH) {
    if (isPreviewCollapsed || manualExpandedOverride) return "none";
    return "collapse";
  }

  return "none";
}

export function shouldResetManualPreviewOverride(containerWidth: number): boolean {
  return containerWidth >= PREVIEW_AUTO_EXPAND_WIDTH;
}
