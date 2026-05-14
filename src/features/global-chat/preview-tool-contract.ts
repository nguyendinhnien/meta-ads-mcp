// Store the bare snake_case tool names (per MCP server). Some BE emit paths
// pass the `mcp__campaign__` prefix from the SDK envelope; others (local dev /
// native Anthropic path) emit the bare form. Lookups normalize the input via
// `stripMcpPrefix` so both shapes resolve.
export const PREVIEW_EMITTING_TOOLS = new Set<string>([
  "chat_first_edit_campaign",
  "chat_first_create_campaign",
  "chat_first_duplicate_campaign",
  "chat_first_list_campaigns",
  "build_campaign_manage_preview",
  "build_campaign_preview",
  "open_duplicate_adset_wizard",
]);

export const DIRECT_ACTION_TOOLS = new Set<string>([
  "duplicate_adset_to_campaign",
]);

function stripMcpPrefix(name: string): string {
  return name.startsWith("mcp__campaign__") ? name.slice("mcp__campaign__".length) : name;
}

export function isDirectActionTool(name: string): boolean {
  return DIRECT_ACTION_TOOLS.has(stripMcpPrefix(name));
}

export function isPreviewEmittingTool(name: string): boolean {
  const bare = stripMcpPrefix(name);
  return PREVIEW_EMITTING_TOOLS.has(bare) && !DIRECT_ACTION_TOOLS.has(bare);
}

export function isCampaignIntentTool(name: string): boolean {
  const bare = stripMcpPrefix(name);
  return PREVIEW_EMITTING_TOOLS.has(bare) && !DIRECT_ACTION_TOOLS.has(bare);
}
