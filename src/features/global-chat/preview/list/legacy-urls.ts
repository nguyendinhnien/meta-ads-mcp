export type LegacyUrlAction =
  | "list"
  | "edit"
  | "duplicate"
  | "manage"
  | "campaign-creator"
  | "adset-creator"
  | "ad-creator";

export type LegacyUrlParams = {
  workspaceCode: string;
  adAccountId: string;
  campaignCode?: string;
};

export function buildLegacyUrl(action: LegacyUrlAction, params: LegacyUrlParams): string {
  const { workspaceCode, adAccountId, campaignCode } = params;
  const q = new URLSearchParams({ workspaceCode, adAccountId });

  switch (action) {
    case "list":
      q.set("view", "list");
      return `/fb/campaigns?${q}`;
    case "edit":
      if (campaignCode) q.set("campaignCode", campaignCode);
      q.set("action", "edit");
      return `/fb/campaign-manage?${q}`;
    case "duplicate":
      if (campaignCode) q.set("campaignCode", campaignCode);
      q.set("action", "copy");
      return `/fb/campaign-manage?${q}`;
    case "manage":
      if (campaignCode) q.set("campaignCode", campaignCode);
      return `/fb/campaign-manage?${q}`;
    case "campaign-creator":
      return `/fb/campaign-creator?${q}`;
    case "adset-creator":
      if (campaignCode) q.set("campaign_ids", campaignCode);
      return `/fb/adset-creator?${q}`;
    case "ad-creator":
      return `/fb/ad-creator?${q}`;
  }
}
