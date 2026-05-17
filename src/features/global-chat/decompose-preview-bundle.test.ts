import { describe, expect, it } from "vitest";
import { decomposePreviewBundle } from "./tool-result-extractors";

describe("decomposePreviewBundle", () => {
  it("extracts campaign_code and campaign_platform_id from top-level fields", () => {
    const events = decomposePreviewBundle([
      {
        text: JSON.stringify({
          preview_id: "cmpm_abc123",
          campaign_code: "camp_xyz",
          campaign_platform_id: "120241307586790705",
          artifact_kind: "campaign_manage",
        }),
      },
    ]);

    expect(events).toEqual([
      {
        kind: "artifact_meta",
        preview_id: "cmpm_abc123",
        artifact_kind: "campaign_manage",
        campaign_code: "camp_xyz",
        campaign_platform_id: "120241307586790705",
      },
    ]);
  });

  it("extracts campaign_code and campaign_platform_id from campaign_ref", () => {
    const events = decomposePreviewBundle([
      {
        text: JSON.stringify({
          preview_id: "cmpm_abc123",
          campaign_ref: {
            campaign_code: "camp_xyz",
            campaign_platform_id: "120241307586790705",
          },
        }),
      },
    ]);

    const meta = events.find((e) => e.kind === "artifact_meta");
    expect(meta).toMatchObject({
      kind: "artifact_meta",
      preview_id: "cmpm_abc123",
      campaign_code: "camp_xyz",
      campaign_platform_id: "120241307586790705",
    });
  });

  it("hoists open_duplicate_adset_wizard tool result into artifact metadata", () => {
    const events = decomposePreviewBundle([
      {
        text: JSON.stringify({
          ui_action: {
            type: "open_duplicate_adset_wizard",
            source: {
              source_adset_id: "adset_1",
              source_campaign_id: "camp_1",
              name: "Adset One",
            },
            campaign_query: {
              workspace_code: "ws_1",
              ad_account_id: "act_1",
            },
          },
        }),
      },
    ]);

    expect(events).toEqual([
      {
        kind: "artifact_meta",
        preview_id: "ui_action:open_duplicate_adset_wizard:adset_1",
        ui_action: {
          type: "open_duplicate_adset_wizard",
          source: {
            source_adset_id: "adset_1",
            source_campaign_id: "camp_1",
            name: "Adset One",
          },
          campaign_query: {
            workspace_code: "ws_1",
            ad_account_id: "act_1",
          },
        },
      },
    ]);
  });

  it("hoists canonical queue deeplink fields from queue_result", () => {
    const events = decomposePreviewBundle([
      {
        text: JSON.stringify({
          preview_id: "cmpm_abc123",
          queue_result: {
            preview_id: "cmpm_abc123",
            queue_group_id: 1128,
            queue_url: "/fb/approval-workflow/?workspaceCode=ws_be&adAccountId=act_be&idQueueGroup=1128",
            workspace_code: "ws_be",
            ad_account_id: "act_be",
            stats: { total: 1 },
            approval_state: "approverL1",
          },
        }),
      },
    ]);

    expect(events).toContainEqual({
      kind: "queue_result",
      preview_id: "cmpm_abc123",
      queue_group_id: 1128,
      queue_url: "/fb/approval-workflow/?workspaceCode=ws_be&adAccountId=act_be&idQueueGroup=1128",
      workspace_code: "ws_be",
      ad_account_id: "act_be",
      stats: { total: 1 },
      approval_state: "approverL1",
      data: undefined,
    });
  });

  it("maps BE list_filters_applied into FE filters_applied", () => {
    const events = decomposePreviewBundle([
      {
        text: JSON.stringify({
          preview_id: "list_123",
          artifact_kind: "list_preview",
          rows: [],
          total_count: 0,
          has_more: false,
          truncated: false,
          list_filters_applied: {
            scope_mode: "single_tenant",
            workspace_code: "workspace_1",
            ad_account_id: "act_1",
            offset: 0,
            limit: 25,
          },
        }),
      },
    ]);

    expect(events).toContainEqual({
      kind: "list_preview",
      preview_id: "list_123",
      rows: [],
      total_count: 0,
      has_more: false,
      truncated: false,
      filters_applied: {
        scope_mode: "single_tenant",
        workspace_code: "workspace_1",
        ad_account_id: "act_1",
        offset: 0,
        limit: 25,
      },
    });
  });
});
