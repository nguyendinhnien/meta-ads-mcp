export const PREVIEW_EMITTING_TOOLS = new Set<string>([
  "mcp__campaign__chat_first_edit_campaign",
  "mcp__campaign__chat_first_create_campaign",
  "mcp__campaign__chat_first_duplicate_campaign",
  "mcp__campaign__chat_first_list_campaigns",
  "mcp__campaign__build_campaign_manage_preview",
  "mcp__campaign__build_campaign_preview",
]);

export function isPreviewEmittingTool(name: string): boolean {
  return PREVIEW_EMITTING_TOOLS.has(name);
}

export function isCampaignIntentTool(name: string): boolean {
  return PREVIEW_EMITTING_TOOLS.has(name);
}
