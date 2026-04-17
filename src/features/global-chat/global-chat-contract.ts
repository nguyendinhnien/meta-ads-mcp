"use client";

export type CampaignManageContractVersion = "campaign_manage_v1";
export type CampaignManageStatus = "ACTIVE" | "PAUSED";

export type CampaignManagePageContext = {
  contract_version: CampaignManageContractVersion;
  surface: "fb_campaign_manage";
  action: "edit" | "copy";
  workspace_code: string;
  ad_account_id: string;
  campaign_code: string;
  original_campaign_platform_id: string;
  revision: number;
  dirty: boolean;
};

export type CampaignManageCampaignPatch = {
  name?: string;
  status?: CampaignManageStatus;
  daily_budget?: number;
  objective?: string;
};

export type CampaignManageAdsetFields = {
  status?: CampaignManageStatus;
  daily_budget?: number;
  optimization_goal?: string;
  saved_audience_id?: string;
};

export type CampaignManageAdFields = {
  status?: CampaignManageStatus;
  creative_ref?: string;
  text_payload?: Record<string, unknown>;
};

export type CampaignManageEditOperation = {
  op: "campaign_bundle.edit";
  source_campaign_id: string;
  campaign_patch?: CampaignManageCampaignPatch;
  adset_patches?: Array<{
    source_adset_id: string;
    action: "update" | "remove";
    fields?: CampaignManageAdsetFields;
  }>;
  ad_patches?: Array<{
    source_ad_id: string;
    action: "update" | "remove";
    fields?: CampaignManageAdFields;
  }>;
};

export type CampaignManageCopyOperation = {
  op: "campaign_bundle.copy";
  client_bundle_id: string;
  source_campaign_id: string;
  target_ad_account_id: string;
  campaign_patch?: CampaignManageCampaignPatch;
  adset_blueprints?: Array<{
    source_adset_id: string;
    action: "clone" | "skip";
    fields?: CampaignManageAdsetFields;
  }>;
  ad_blueprints?: Array<{
    source_ad_id: string;
    parent_source_adset_id: string;
    action: "clone" | "skip";
    fields?: CampaignManageAdFields;
  }>;
};

export type CampaignManageOperation =
  | CampaignManageEditOperation
  | CampaignManageCopyOperation;

export type CampaignManageDraftContext = {
  contract_version: CampaignManageContractVersion;
  source_ref: {
    workspace_code: string;
    ad_account_id: string;
    campaign_code: string;
    campaign_platform_id: string;
  };
  summary: {
    campaign_count: number;
    adset_count: number;
    ad_count: number;
    changed_fields: string[];
    changed_entity_ids: string[];
  };
  operations: CampaignManageOperation[];
};

export type GlobalChatAgentContext = {
  pageContext?: CampaignManagePageContext | null;
  draftContext?: CampaignManageDraftContext | null;
};

export type CampaignManageRiskSummaryEvent = {
  kind: "risk_summary";
  preview_id: string;
  auto_run_eligible: boolean;
  blocked_reasons: string[];
  drift_status: "clean" | "rebased_safe" | "blocked_drift";
  threshold_profile: "conservative";
  totals: { campaigns: number; adsets: number; ads: number };
};

export type CampaignManageQueueContract = {
  log_endpoint: string;
  queue_endpoint: string;
  creation_type: string;
};

export type CampaignManageAudit = {
  preview_id: string;
  contract_version: CampaignManageContractVersion;
  surface: "fb_campaign_manage";
  action: "edit" | "copy";
  revision: number;
  dirty: boolean;
  source_ref: {
    workspace_code: string;
    ad_account_id: string;
    campaign_code: string;
    campaign_platform_id: string;
  };
  source_ad_account_id: string;
  target_ad_account_id: string;
  changed_fields: string[];
  changed_entity_ids: string[];
  drift_status: "clean" | "rebased_safe" | "blocked_drift";
  blocked_reasons: string[];
  threshold_profile: "conservative";
  payload_fingerprint: string;
  queue_contract: CampaignManageQueueContract;
};

export type CampaignManageDiffData = {
  op: CampaignManageOperation["op"];
  source_campaign_id: string;
  changed_fields: string[];
  campaign_patch?: CampaignManageCampaignPatch;
  adset_patches?: Array<{
    source_adset_id: string;
    action: "update" | "remove";
    fields?: CampaignManageAdsetFields;
  }>;
  ad_patches?: Array<{
    source_ad_id: string;
    action: "update" | "remove";
    fields?: CampaignManageAdFields;
  }>;
  target_ad_account_id?: string;
  adset_blueprints?: Array<{
    source_adset_id: string;
    action: "clone" | "skip";
    fields?: CampaignManageAdsetFields;
  }>;
  ad_blueprints?: Array<{
    source_ad_id: string;
    parent_source_adset_id: string;
    action: "clone" | "skip";
    fields?: CampaignManageAdFields;
  }>;
};

export type CampaignManageExecutionPlanData = {
  surface: "fb_campaign_manage";
  action: "edit" | "copy";
  creation_type: string;
  queue_contract: CampaignManageQueueContract;
  audit: CampaignManageAudit;
  steps: string[];
  blocked_reasons: string[];
};

export type CampaignManageCampaignDiffEvent = {
  kind: "campaign_diff";
  preview_id: string;
  data: CampaignManageDiffData;
};

export type CampaignManageExecutionPlanEvent = {
  kind: "execution_plan";
  preview_id: string;
  data: CampaignManageExecutionPlanData;
};

export type CampaignManageQueueResultEvent = {
  kind: "queue_result";
  preview_id: string;
  queue_group_id: number;
  stats: Record<string, unknown>;
  approval_state: string;
  data?: Record<string, unknown> & { audit?: CampaignManageAudit };
};

export type CampaignManagePreviewEvent =
  | CampaignManageRiskSummaryEvent
  | CampaignManageCampaignDiffEvent
  | CampaignManageExecutionPlanEvent
  | CampaignManageQueueResultEvent;

export type CampaignManagePreviewPayload = {
  type: "campaign_manage";
  previewId: string;
  riskSummary?: CampaignManageRiskSummaryEvent;
  campaignDiff?: CampaignManageCampaignDiffEvent;
  executionPlan?: CampaignManageExecutionPlanEvent;
  queueResult?: CampaignManageQueueResultEvent;
};

export type LegacyPreviewPayload = {
  type: "campaign" | "queue" | "report" | "json" | "html";
  data: unknown;
};

export type PreviewPayload = LegacyPreviewPayload | CampaignManagePreviewPayload;

export function mergeCampaignManagePreview(
  current: PreviewPayload | null,
  incoming: CampaignManagePreviewEvent,
): CampaignManagePreviewPayload {
  const base =
    current?.type === "campaign_manage" && current.previewId === incoming.preview_id
      ? current
      : {
          type: "campaign_manage" as const,
          previewId: incoming.preview_id,
        };

  if (incoming.kind === "risk_summary") {
    return { ...base, riskSummary: incoming };
  }
  if (incoming.kind === "campaign_diff") {
    return { ...base, campaignDiff: incoming };
  }
  if (incoming.kind === "execution_plan") {
    return { ...base, executionPlan: incoming };
  }
  return { ...base, queueResult: incoming };
}
