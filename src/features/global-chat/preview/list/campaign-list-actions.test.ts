import { describe, expect, it } from "vitest";
import { buildCampaignListActionMessage } from "./campaign-list-actions";

describe("buildCampaignListActionMessage", () => {
  it("builds an agent-readable target campaign selection for adset duplicate", () => {
    expect(buildCampaignListActionMessage("cmp_target_1", "use_as_target")).toBe(
      "Use campaign cmp_target_1 as target_campaign_id for duplicate_adset_to_campaign.",
    );
  });

  it("includes row scope when provided", () => {
    expect(
      buildCampaignListActionMessage("cmp_target_1", "edit", {
        workspace_code: "ws_1",
        ad_account_id: "act_1",
      }),
    ).toBe("Edit campaign cmp_target_1 in workspace ws_1, ad account act_1");
  });
});
