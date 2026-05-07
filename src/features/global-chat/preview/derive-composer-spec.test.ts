import { describe, it, expect } from "vitest";
import { deriveComposerSpecFromTools } from "./derive-composer-spec";
import type { ToolCall } from "../chat-types";

function tool(name: string, input: Record<string, unknown>): ToolCall {
  return { name, input };
}

describe("deriveComposerSpecFromTools", () => {
  it("returns {} for empty or missing tool list", () => {
    expect(deriveComposerSpecFromTools([])).toEqual({});
    expect(deriveComposerSpecFromTools(undefined)).toEqual({});
  });

  it("ignores tools with no known input keys", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("mcp__campaign__get_workspace_context", { workspaceCode: "x" }),
      ]),
    ).toEqual({});
  });

  it("maps every known input key to the ComposerSpec shape", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("mcp__campaign__chat_first_create_campaign", {
          game_id: "cacheta_br",
          country_codes: ["BR"],
          app_code: "app_xyz",
          page_code: "page_abc",
          optimization_goal: "APP_INSTALLS",
          adset_daily_budgets: [10, 10],
          campaign_daily_budgets: [20],
          saved_audience_ids: ["aud_1", "aud_2"],
          creative_pack_ids: ["asset_a", "asset_b"],
          restructure_mode: "B",
          status: "ACTIVE",
        }),
      ]),
    ).toEqual({
      game_id: "cacheta_br",
      country_codes: ["BR"],
      app_code: "app_xyz",
      page_code: "page_abc",
      optimization_goal: "APP_INSTALLS",
      adset_daily_budgets: [10, 10],
      campaign_daily_budgets: [20],
      saved_audience_ids: ["aud_1", "aud_2"],
      creative_pack_ids: ["asset_a", "asset_b"],
      restructure_mode: "B",
      status: "ACTIVE",
    });
  });

  it("later tool overrides earlier value", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("a", { country_codes: ["US"] }),
        tool("b", { country_codes: ["BR"] }),
      ]),
    ).toEqual({ country_codes: ["BR"] });
  });

  it("empty array from later tool does NOT clobber earlier value", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("a", { saved_audience_ids: ["aud_1"] }),
        tool("b", { saved_audience_ids: [] }),
      ]),
    ).toEqual({ saved_audience_ids: ["aud_1"] });
  });

  it("blank string from later tool does NOT clobber earlier value", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("a", { app_code: "app_xyz" }),
        tool("b", { app_code: "" }),
      ]),
    ).toEqual({ app_code: "app_xyz" });
  });

  it("coerces numeric-string budgets and drops non-positive values", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("a", { adset_daily_budgets: ["25", 30, 0, -5] }),
      ]),
    ).toEqual({ adset_daily_budgets: [25, 30] });
  });

  it("ignores unknown status values", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("a", { status: "ARCHIVED" }),
      ]),
    ).toEqual({});
  });

  it("merges partial inputs across multiple tools", () => {
    expect(
      deriveComposerSpecFromTools([
        tool("a", { game_id: "cacheta_br" }),
        tool("b", { country_codes: ["BR"] }),
        tool("c", { app_code: "app_xyz", status: "PAUSED" }),
      ]),
    ).toEqual({
      game_id: "cacheta_br",
      country_codes: ["BR"],
      app_code: "app_xyz",
      status: "PAUSED",
    });
  });
});
