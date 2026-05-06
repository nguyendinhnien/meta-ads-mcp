import type { CampaignManagePreviewPayload } from "../global-chat-contract";

export type PreviewPaneState =
  | { kind: "idle" }
  | { kind: "resolving"; display: "receipt" | "skeleton" }
  | { kind: "composer_create" }
  | { kind: "composer_edit" }
  | { kind: "list"; previewId: string }
  | { kind: "artifact"; previewId: string; artifactKind: CampaignManagePreviewPayload["artifact_kind"] }
  | { kind: "confirming"; previewId: string }
  | { kind: "published"; previewId: string; queueGroupId: number }
  | { kind: "publish_failed"; previewId: string };

export type PreviewPaneStateInput = {
  bundle: CampaignManagePreviewPayload | null;
  composerOpen: boolean;
  editComposerSeedPresent: boolean;
  agentActive?: boolean;
  hasCampaignIntent?: boolean;
  intentRowsCount?: number;
  queueGroupId?: number;
  isConfirming?: boolean;
  confirmErrorMessage?: string;
};

export function derivePreviewPaneState(input: PreviewPaneStateInput): PreviewPaneState {
  const {
    bundle,
    composerOpen,
    editComposerSeedPresent,
    agentActive = false,
    hasCampaignIntent = false,
    intentRowsCount = 0,
    queueGroupId,
    isConfirming = false,
    confirmErrorMessage,
  } = input;

  if (composerOpen && !bundle && editComposerSeedPresent) return { kind: "composer_edit" };
  if (composerOpen && !bundle) return { kind: "composer_create" };

  if (!bundle) {
    if (hasCampaignIntent && agentActive) {
      return { kind: "resolving", display: intentRowsCount > 0 ? "receipt" : "skeleton" };
    }
    return { kind: "idle" };
  }

  if (queueGroupId !== undefined) {
    return { kind: "published", previewId: bundle.previewId, queueGroupId };
  }

  if (bundle.queueResult && bundle.queueResult.queue_group_id <= 0) {
    return { kind: "publish_failed", previewId: bundle.previewId };
  }

  if (confirmErrorMessage) {
    return { kind: "publish_failed", previewId: bundle.previewId };
  }

  if (isConfirming || bundle.preview_state === "locked") {
    return { kind: "confirming", previewId: bundle.previewId };
  }

  if (bundle.artifact_kind === "list_preview") {
    return { kind: "list", previewId: bundle.previewId };
  }

  return { kind: "artifact", previewId: bundle.previewId, artifactKind: bundle.artifact_kind };
}
