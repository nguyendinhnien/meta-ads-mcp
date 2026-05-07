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

  it("allows open_duplicate_adset_wizard to emit a UI action", () => {
    const tool = "mcp__campaign__open_duplicate_adset_wizard";

    expect(isDirectActionTool(tool)).toBe(false);
    expect(isPreviewEmittingTool(tool)).toBe(true);
    expect(isCampaignIntentTool(tool)).toBe(true);
  });
});
