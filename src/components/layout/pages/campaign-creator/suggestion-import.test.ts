import { describe, expect, it } from "vitest";

import {
  getSourceAdsetIds,
  getSuggestionImportMode,
  getTargetAdsetIds,
  groupSuggestionsByTargetAdset,
  normalizeSuggestionTarget,
} from "./suggestion-import";

describe("campaign creator suggestion import helpers", () => {
  it("normalizes valid target adset ids", () => {
    expect(normalizeSuggestionTarget({ targetLevel: "adset", targetAdsetId: " 120250447457400197 " })).toEqual({
      targetLevel: "adset",
      targetAdsetId: "120250447457400197",
    });
  });

  it("rejects invalid target levels", () => {
    expect(normalizeSuggestionTarget({ targetLevel: "campaign", targetAdsetId: "120250447457400197" })).toBeNull();
    expect(normalizeSuggestionTarget({ targetLevel: "adset" })).toBeNull();
  });

  it("detects source and target import modes", () => {
    expect(getSuggestionImportMode([
      {
        suggestionId: "sug_1",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: [],
        reason: "Source only.",
      },
    ])).toBe("source-adset");

    expect(getSuggestionImportMode([
      {
        suggestionId: "sug_2",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: ["120250906902680197"],
        reason: "Targeted.",
        target: { targetLevel: "adset", targetAdsetId: "120250447457400197" },
      },
    ])).toBe("target-adset");
  });

  it("groups suggestions by target adset", () => {
    const suggestions = [
      {
        suggestionId: "sug_1",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: ["120250906902680197"],
        reason: "Crochet to Mass.",
        target: { targetLevel: "adset" as const, targetAdsetId: "120250447457400197" },
      },
      {
        suggestionId: "sug_2",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: ["120250906902780197"],
        reason: "Crochet to China.",
        target: { targetLevel: "adset" as const, targetAdsetId: "120250563496390197" },
      },
    ];

    expect(getSourceAdsetIds(suggestions)).toEqual(["120250906902880197"]);
    expect(getTargetAdsetIds(suggestions)).toEqual(["120250447457400197", "120250563496390197"]);
    expect(groupSuggestionsByTargetAdset(suggestions).get("120250447457400197")?.[0]?.suggestionId).toBe("sug_1");
  });
});
