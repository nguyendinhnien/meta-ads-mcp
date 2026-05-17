export type CampaignListRowAction =
  | "edit"
  | "duplicate"
  | "pause"
  | "view_fb"
  | "use_as_target";

export type CampaignListRowScope = {
  workspace_code?: string;
  ad_account_id?: string;
};

function formatScopeSuffix(scope?: CampaignListRowScope): string {
  if (!scope) return "";
  const ws = scope.workspace_code;
  const ad = scope.ad_account_id;
  if (ws && ad) return ` in workspace ${ws}, ad account ${ad}`;
  if (ws) return ` in workspace ${ws}`;
  if (ad) return ` in ad account ${ad}`;
  return "";
}

export function buildCampaignListActionMessage(
  campaignId: string,
  action: CampaignListRowAction,
  scope?: CampaignListRowScope,
): string {
  const scopeSuffix = formatScopeSuffix(scope);
  if (action === "use_as_target") {
    return `Use campaign ${campaignId} as target_campaign_id for duplicate_adset_to_campaign${scopeSuffix}.`;
  }
  if (action === "edit") return `Edit campaign ${campaignId}${scopeSuffix}`;
  if (action === "duplicate") return `Duplicate campaign ${campaignId}${scopeSuffix}`;
  if (action === "pause") return `Pause campaign ${campaignId}${scopeSuffix}`;
  return "";
}
