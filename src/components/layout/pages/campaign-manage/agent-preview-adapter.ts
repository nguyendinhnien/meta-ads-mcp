import type { CampaignConfig } from "@/lib/types";
import type {
  CampaignManageCopyOperation,
  CampaignManageDraftContext,
  CampaignManageEditOperation,
  CampaignManageOperation,
  GlobalChatAgentContext,
} from "@/features/global-chat/global-chat-contract";

type BuildAgentContextArgs = {
  action: "copy" | "edit" | "create";
  workspaceCode: string;
  campaignCode: string;
  currentAdAccountId: string;
  campaign: CampaignConfig;
  fbCampaign: any;
  fbAdsets: any[];
  fbAds: any[];
  cloneCampaigns: any[];
};

function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function buildCampaignPatch(campaign: any, sourceCampaign: any) {
  const patch: Record<string, unknown> = {};

  if (campaign.name && campaign.name !== sourceCampaign?.name) patch.name = campaign.name;
  if (campaign.status && campaign.status !== sourceCampaign?.status) patch.status = campaign.status;

  const currentBudget = toNumber(campaign.daily_budget);
  const sourceBudget = toNumber(sourceCampaign?.daily_budget);
  if (currentBudget !== undefined && currentBudget !== sourceBudget) {
    patch.daily_budget = currentBudget;
  }

  if (campaign.objective && campaign.objective !== sourceCampaign?.objective) {
    patch.objective = campaign.objective;
  }

  return Object.keys(patch).length > 0 ? patch : undefined;
}

function buildEditOperation(
  campaign: any,
  sourceCampaign: any,
  sourceAdsets: Map<string, any>,
  sourceAds: Map<string, any>,
): CampaignManageEditOperation | null {
  const campaignPatch = buildCampaignPatch(campaign, sourceCampaign);
  const adsetPatches = (campaign.adsets ?? []).flatMap((adset: any) => {
    if (!adset?.id) return [];
    if (adset.zps_action === "delete_adset") {
      return [{ source_adset_id: adset.id, action: "remove" as const }];
    }

    const sourceAdset = sourceAdsets.get(adset.id);
    if (!sourceAdset) return [];

    const fields: Record<string, unknown> = {};
    if (adset.status && adset.status !== sourceAdset.status) fields.status = adset.status;

    const currentBudget = toNumber(adset.daily_budget);
    const sourceBudget = toNumber(sourceAdset.daily_budget);
    if (currentBudget !== undefined && currentBudget !== sourceBudget) {
      fields.daily_budget = currentBudget;
    }

    if (
      adset.optimization_goal &&
      adset.optimization_goal !== sourceAdset.optimization_goal
    ) {
      fields.optimization_goal = adset.optimization_goal;
    }

    const currentAudienceId = adset.saved_audience?.id ?? adset.saved_audience_id;
    const sourceAudienceId =
      sourceAdset.saved_audience?.id ?? sourceAdset.saved_audience_id;
    if (currentAudienceId && currentAudienceId !== sourceAudienceId) {
      fields.saved_audience_id = currentAudienceId;
    }

    return Object.keys(fields).length > 0
      ? [{ source_adset_id: adset.id, action: "update" as const, fields }]
      : [];
  });

  const adPatches = (campaign.adsets ?? []).flatMap((adset: any) =>
    (adset.ads ?? []).flatMap((ad: any) => {
      if (!ad?.id) return [];
      if (ad.zps_action === "delete_ad") {
        return [{ source_ad_id: ad.id, action: "remove" as const }];
      }
      const sourceAd = sourceAds.get(ad.id);
      if (!sourceAd) return [];

      const fields: Record<string, unknown> = {};
      if (ad.status && ad.status !== sourceAd.status) fields.status = ad.status;

      const currentCreativeId = ad.creative?.id;
      const sourceCreativeId = sourceAd.creative?.id;
      if (currentCreativeId && currentCreativeId !== sourceCreativeId) {
        fields.creative_ref = currentCreativeId;
      }

      return Object.keys(fields).length > 0
        ? [{ source_ad_id: ad.id, action: "update" as const, fields }]
        : [];
    }),
  );

  if (!campaignPatch && adsetPatches.length === 0 && adPatches.length === 0) {
    return null;
  }

  return {
    op: "campaign_bundle.edit",
    source_campaign_id: campaign.id ?? sourceCampaign?.id ?? "",
    ...(campaignPatch ? { campaign_patch: campaignPatch } : {}),
    ...(adsetPatches.length > 0 ? { adset_patches: adsetPatches } : {}),
    ...(adPatches.length > 0 ? { ad_patches: adPatches } : {}),
  };
}

function buildCopyOperation(
  campaign: any,
  sourceCampaign: any,
  sourceAdsets: Map<string, any>,
  sourceAds: Map<string, any>,
  targetAdAccountId: string,
  index: number,
): CampaignManageCopyOperation | null {
  const campaignPatch = buildCampaignPatch(campaign, sourceCampaign);
  const adsetBlueprints = (campaign.adsets ?? []).flatMap((adset: any) => {
    if (!adset?.id) return [];
    const sourceAdset = sourceAdsets.get(adset.id);
    if (!sourceAdset) return [];

    const fields: Record<string, unknown> = {};
    const currentBudget = toNumber(adset.daily_budget);
    const sourceBudget = toNumber(sourceAdset.daily_budget);
    if (currentBudget !== undefined && currentBudget !== sourceBudget) {
      fields.daily_budget = currentBudget;
    }
    if (
      adset.optimization_goal &&
      adset.optimization_goal !== sourceAdset.optimization_goal
    ) {
      fields.optimization_goal = adset.optimization_goal;
    }
    const currentAudienceId = adset.saved_audience?.id ?? adset.saved_audience_id;
    const sourceAudienceId =
      sourceAdset.saved_audience?.id ?? sourceAdset.saved_audience_id;
    if (currentAudienceId && currentAudienceId !== sourceAudienceId) {
      fields.saved_audience_id = currentAudienceId;
    }

    return [
      {
        source_adset_id: adset.id,
        action: "clone" as const,
        ...(Object.keys(fields).length > 0 ? { fields } : {}),
      },
    ];
  });

  const adBlueprints = (campaign.adsets ?? []).flatMap((adset: any) =>
    (adset.ads ?? []).flatMap((ad: any) => {
      if (!ad?.id || !adset?.id) return [];
      const sourceAd = sourceAds.get(ad.id);
      if (!sourceAd) return [];

      const fields: Record<string, unknown> = {};
      if (ad.status && ad.status !== sourceAd.status) fields.status = ad.status;
      const currentCreativeId = ad.creative?.id;
      const sourceCreativeId = sourceAd.creative?.id;
      if (currentCreativeId && currentCreativeId !== sourceCreativeId) {
        fields.creative_ref = currentCreativeId;
      }

      return [
        {
          source_ad_id: ad.id,
          parent_source_adset_id: adset.id,
          action: "clone" as const,
          ...(Object.keys(fields).length > 0 ? { fields } : {}),
        },
      ];
    }),
  );

  if (adsetBlueprints.length === 0) return null;

  return {
    op: "campaign_bundle.copy",
    client_bundle_id: `campaign_copy_${index + 1}`,
    source_campaign_id: campaign.id ?? sourceCampaign?.id ?? "",
    target_ad_account_id: targetAdAccountId,
    ...(campaignPatch ? { campaign_patch: campaignPatch } : {}),
    adset_blueprints: adsetBlueprints,
    ad_blueprints: adBlueprints,
  };
}

export function buildCampaignManageAgentContext({
  action,
  workspaceCode,
  campaignCode,
  currentAdAccountId,
  campaign,
  fbCampaign,
  fbAdsets,
  fbAds,
  cloneCampaigns,
}: BuildAgentContextArgs): GlobalChatAgentContext | null {
  if ((action !== "edit" && action !== "copy") || !campaign?.campaignPlatformId || !currentAdAccountId) {
    return null;
  }

  const sourceAdsets = new Map((fbAdsets ?? []).map((adset: any) => [adset.id, adset]));
  const sourceAds = new Map((fbAds ?? []).map((ad: any) => [ad.id, ad]));

  const operations = (cloneCampaigns ?? []).reduce<CampaignManageOperation[]>(
    (acc, currentCampaign: any, index: number) => {
      if (action === "edit") {
        const operation = buildEditOperation(
          currentCampaign,
          fbCampaign,
          sourceAdsets,
          sourceAds,
        );
        return operation ? [...acc, operation] : acc;
      }

      const operation = buildCopyOperation(
        currentCampaign,
        fbCampaign,
        sourceAdsets,
        sourceAds,
        currentAdAccountId,
        index,
      );
      return operation ? [...acc, operation] : acc;
    },
    [],
  );

  const changedFields = unique(
    operations.flatMap((operation) => {
      if (operation.op === "campaign_bundle.edit") {
        return [
          ...Object.keys(operation.campaign_patch ?? {}),
          ...(operation.adset_patches ?? []).flatMap((patch) => Object.keys(patch.fields ?? {})),
          ...(operation.ad_patches ?? []).flatMap((patch) => Object.keys(patch.fields ?? {})),
        ];
      }
      return [
        ...Object.keys(operation.campaign_patch ?? {}),
        ...(operation.adset_blueprints ?? []).flatMap((blueprint) => Object.keys(blueprint.fields ?? {})),
        ...(operation.ad_blueprints ?? []).flatMap((blueprint) => Object.keys(blueprint.fields ?? {})),
      ];
    }),
  );

  const changedEntityIds = unique(
    operations.flatMap((operation) => {
      if (operation.op === "campaign_bundle.edit") {
        return [
          operation.source_campaign_id,
          ...(operation.adset_patches ?? []).map((patch) => patch.source_adset_id),
          ...(operation.ad_patches ?? []).map((patch) => patch.source_ad_id),
        ];
      }
      return [
        operation.source_campaign_id,
        ...(operation.adset_blueprints ?? []).map((blueprint) => blueprint.source_adset_id),
        ...(operation.ad_blueprints ?? []).map((blueprint) => blueprint.source_ad_id),
      ];
    }),
  );

  const draftContext: CampaignManageDraftContext | null =
    operations.length > 0
      ? {
          contract_version: "campaign_manage_v1",
          source_ref: {
            workspace_code: workspaceCode,
            ad_account_id: campaign.adAccountId,
            campaign_code: campaignCode,
            campaign_platform_id: campaign.campaignPlatformId,
          },
          summary: {
            campaign_count: operations.length,
            adset_count: operations.reduce((total, operation) => {
              if (operation.op === "campaign_bundle.edit") {
                return total + (operation.adset_patches?.length ?? 0);
              }
              return total + (operation.adset_blueprints?.length ?? 0);
            }, 0),
            ad_count: operations.reduce((total, operation) => {
              if (operation.op === "campaign_bundle.edit") {
                return total + (operation.ad_patches?.length ?? 0);
              }
              return total + (operation.ad_blueprints?.length ?? 0);
            }, 0),
            changed_fields: changedFields,
            changed_entity_ids: changedEntityIds,
          },
          operations,
        }
      : null;

  return {
    pageContext: {
      contract_version: "campaign_manage_v1",
      surface: "fb_campaign_manage",
      action,
      workspace_code: workspaceCode,
      ad_account_id: currentAdAccountId,
      campaign_code: campaignCode,
      original_campaign_platform_id: campaign.campaignPlatformId,
      revision: operations.length,
      dirty: Boolean(draftContext),
    },
    draftContext,
  };
}
