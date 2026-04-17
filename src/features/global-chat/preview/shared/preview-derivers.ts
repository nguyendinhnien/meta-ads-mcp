import type {
  CampaignManageDiffData,
  CampaignManageExecutionPlanData,
  CampaignManagePageContext,
} from "@/features/global-chat/global-chat-contract";

export type SourceTargetMapping = {
  sourceAdAccountId: string;
  targetAdAccountId: string;
  isCrossAccount: boolean;
  preservedFields: string[];
  adaptedFields: string[];
  skippedEntities: string[];
};

export function deriveSourceTargetMapping(
  diff: CampaignManageDiffData | undefined,
  page: CampaignManagePageContext,
): SourceTargetMapping | null {
  if (!diff || diff.op !== "campaign_bundle.copy") return null;
  const targetAdAccountId = diff.target_ad_account_id ?? page.ad_account_id;
  const sourceAdAccountId = page.ad_account_id;
  const adaptedFields = diff.changed_fields ?? [];

  const skippedEntities = [
    ...(diff.adset_blueprints ?? [])
      .filter((b) => b.action === "skip")
      .map((b) => b.source_adset_id),
    ...(diff.ad_blueprints ?? [])
      .filter((b) => b.action === "skip")
      .map((b) => b.source_ad_id),
  ];

  const knownFields = ["name", "status", "daily_budget", "objective", "targeting", "creative_ref"];
  const preservedFields = knownFields.filter((f) => !adaptedFields.includes(f));

  return {
    sourceAdAccountId,
    targetAdAccountId,
    isCrossAccount: sourceAdAccountId !== targetAdAccountId,
    preservedFields,
    adaptedFields,
    skippedEntities,
  };
}

export function deriveCreativeRefs(
  diff: CampaignManageDiffData | undefined,
  _executionPlan: CampaignManageExecutionPlanData | undefined,
): Array<{ assetCode: string }> {
  if (!diff) return [];
  const refs: string[] = [];

  for (const patch of diff.ad_patches ?? []) {
    const ref = patch.fields?.creative_ref;
    if (typeof ref === "string" && ref) refs.push(ref);
  }
  for (const bp of diff.ad_blueprints ?? []) {
    const ref = bp.fields?.creative_ref;
    if (typeof ref === "string" && ref) refs.push(ref);
  }

  const unique = Array.from(new Set(refs));
  return unique.map((assetCode) => ({ assetCode }));
}
