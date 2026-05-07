import { describe, expect, it } from "vitest";
import { decomposePreviewBundle } from "./use-global-chat-messages";

describe("decomposePreviewBundle", () => {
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
