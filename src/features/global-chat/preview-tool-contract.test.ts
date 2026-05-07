import { describe, expect, it } from "vitest";
import {
  isCampaignIntentTool,
  isDirectActionTool,
  isPreviewEmittingTool,
} from "./preview-tool-contract";

describe("preview tool contract", () => {
  it("treats duplicate_adset_to_campaign as a direct queue action, not a preview tool", () => {
    const tool = "mcp__campaign__duplicate_adset_to_campaign";

    expect(isDirectActionTool(tool)).toBe(true);
    expect(isPreviewEmittingTool(tool)).toBe(false);
    expect(isCampaignIntentTool(tool)).toBe(false);
  });
});
