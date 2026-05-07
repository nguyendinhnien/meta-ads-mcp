export type CampaignListRowAction =
  | "edit"
  | "duplicate"
  | "pause"
  | "view_fb"
  | "use_as_target";

export function buildCampaignListActionMessage(
  campaignId: string,
  action: CampaignListRowAction,
): string {
  if (action === "use_as_target") {
    return `Use campaign ${campaignId} as target_campaign_id for duplicate_adset_to_campaign.`;
  }
  if (action === "edit") return `Edit campaign ${campaignId}`;
  if (action === "duplicate") return `Duplicate campaign ${campaignId}`;
  if (action === "pause") return `Pause campaign ${campaignId}`;
  return "";
}
