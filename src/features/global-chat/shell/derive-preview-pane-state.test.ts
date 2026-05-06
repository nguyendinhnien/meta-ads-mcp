import { describe, expect, it } from "vitest";
import { derivePreviewPaneState } from "./derive-preview-pane-state";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

function bundle(overrides: Partial<CampaignManagePreviewPayload> = {}): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "cmpm_1",
    artifact_kind: "create_preview",
    preview_state: "proposed",
    ...overrides,
  };
}

describe("derivePreviewPaneState", () => {
  it("routes composer edit before idle when no bundle exists", () => {
    expect(derivePreviewPaneState({ bundle: null, composerOpen: true, editComposerSeedPresent: true })).toEqual({
      kind: "composer_edit",
    });
  });

  it("routes composer create when composer is open without edit seed", () => {
    expect(derivePreviewPaneState({ bundle: null, composerOpen: true, editComposerSeedPresent: false })).toEqual({
      kind: "composer_create",
    });
  });

  it("routes active campaign intent without bundle to resolving", () => {
    expect(derivePreviewPaneState({
      bundle: null,
      composerOpen: false,
      editComposerSeedPresent: false,
      hasCampaignIntent: true,
      agentActive: true,
      intentRowsCount: 2,
    })).toEqual({ kind: "resolving", display: "receipt" });
  });

  it("routes list artifacts separately from single-campaign artifacts", () => {
    expect(derivePreviewPaneState({
      bundle: bundle({ artifact_kind: "list_preview" }),
      composerOpen: false,
      editComposerSeedPresent: false,
    })).toEqual({ kind: "list", previewId: "cmpm_1" });
  });

  it("routes locked artifacts without queue as confirming/finalizing", () => {
    expect(derivePreviewPaneState({
      bundle: bundle({ preview_state: "locked" }),
      composerOpen: false,
      editComposerSeedPresent: false,
    })).toEqual({ kind: "confirming", previewId: "cmpm_1" });
  });

  it("routes queue success to published", () => {
    expect(derivePreviewPaneState({
      bundle: bundle(),
      composerOpen: false,
      editComposerSeedPresent: false,
      queueGroupId: 42,
    })).toEqual({ kind: "published", previewId: "cmpm_1", queueGroupId: 42 });
  });

  it("routes non-positive queue result to publish_failed", () => {
    expect(derivePreviewPaneState({
      bundle: bundle({
        queueResult: {
          kind: "queue_result",
          preview_id: "cmpm_1",
          queue_group_id: 0,
          approval_state: "failed",
          stats: {},
        },
      }),
      composerOpen: false,
      editComposerSeedPresent: false,
    })).toEqual({ kind: "publish_failed", previewId: "cmpm_1" });
  });
});
