export const PREVIEW_EMITTING_TOOLS = new Set<string>([
  "mcp__campaign__chat_first_edit_campaign",
  "mcp__campaign__chat_first_create_campaign",
  "mcp__campaign__chat_first_duplicate_campaign",
  "mcp__campaign__chat_first_list_campaigns",
  "mcp__campaign__build_campaign_manage_preview",
  "mcp__campaign__build_campaign_preview",
  "mcp__campaign__open_duplicate_adset_wizard",
]);

export const DIRECT_ACTION_TOOLS = new Set<string>([
  "mcp__campaign__duplicate_adset_to_campaign",
]);

export function isDirectActionTool(name: string): boolean {
  return DIRECT_ACTION_TOOLS.has(name);
}

export function isPreviewEmittingTool(name: string): boolean {
  return PREVIEW_EMITTING_TOOLS.has(name) && !isDirectActionTool(name);
}

export function isCampaignIntentTool(name: string): boolean {
  return PREVIEW_EMITTING_TOOLS.has(name) && !isDirectActionTool(name);
}
