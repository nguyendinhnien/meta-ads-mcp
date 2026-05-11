import { describe, expect, it } from "vitest";
import { decomposePreviewBundle } from "./use-global-chat-messages";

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
});
