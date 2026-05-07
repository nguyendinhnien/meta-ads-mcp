import type {
  CampaignManagePreviewPayload,
  EditableFieldSpec,
} from "../global-chat-contract";

export type DuplicateAdsetRef = {
  index: number;
  source_adset_id?: string;
  source_campaign_id?: string;
  name?: string;
  daily_budget?: number;
  status?: unknown;
  audience?: string;
};

export type DuplicateAdsetIntent = {
  source_adset_id: string;
  source_campaign_id: string;
  target_campaign_ids: string[];
  number_of_copies: number;
};

export type DuplicateAdsetCampaignQuery = {
  platform?: string;
  gameId?: string;
  budgetStrategy?: "campaign" | "adset";
};

const ADSET_FIELD_RE = /(?:^|\.)(?:adsets)\[(\d+)\]\.([a-z_]+)$/i;
const ID_FIELDS = new Set(["id", "adset_id", "source_adset_id"]);

function readValue(spec: EditableFieldSpec): unknown {
  return spec.current_value ?? spec.agent_suggested_value ?? spec.locked_display_current;
}

function readString(spec: EditableFieldSpec): string | undefined {
  const value = readValue(spec);
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function clampDuplicateCopies(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(10, Math.max(1, Math.trunc(value)));
}

export function resolveSourceCampaignId(bundle: CampaignManagePreviewPayload): string | undefined {
  return (
    bundle.campaignDiff?.data.source_campaign_id ||
    bundle.executionPlan?.data.audit.source_ref.campaign_platform_id ||
    bundle.executionPlan?.data.audit.source_ref.campaign_code
  );
}

export function deriveDuplicateCampaignQuery(
  bundle: CampaignManagePreviewPayload,
): DuplicateAdsetCampaignQuery {
  const campaignCode = bundle.executionPlan?.data.audit.source_ref.campaign_code;
  const parts = campaignCode?.split("|") ?? [];
  const campaignBudget = bundle.editable_fields?.["campaigns[0].daily_budget"];
  const campaignBudgetValue = campaignBudget ? readValue(campaignBudget) : undefined;
  const budgetStrategy =
    typeof campaignBudgetValue === "number"
      ? campaignBudgetValue > 0
        ? "campaign"
        : "adset"
      : undefined;

  return {
    platform: parts[3] || undefined,
    gameId: parts[5] || undefined,
    budgetStrategy,
  };
}

export function collectAdsetDuplicateRefs(
  fields: Record<string, EditableFieldSpec>,
  sourceCampaignId?: string,
): DuplicateAdsetRef[] {
  const byIndex = new Map<number, DuplicateAdsetRef>();
  const ensure = (index: number) => {
    const current = byIndex.get(index) ?? { index, source_campaign_id: sourceCampaignId };
    if (sourceCampaignId && !current.source_campaign_id) current.source_campaign_id = sourceCampaignId;
    byIndex.set(index, current);
    return current;
  };

  for (const [path, spec] of Object.entries(fields)) {
    const match = path.match(ADSET_FIELD_RE);
    if (!match) continue;
    const index = Number(match[1]);
    const field = match[2];
    const ref = ensure(index);

    if (ID_FIELDS.has(field)) {
      ref.source_adset_id = readString(spec) ?? ref.source_adset_id;
    } else if (field === "name") {
      ref.name = readString(spec) ?? ref.name;
    } else if (field === "daily_budget") {
      const value = readValue(spec);
      if (typeof value === "number") ref.daily_budget = value;
    } else if (field === "status") {
      ref.status = readValue(spec);
    } else if (field === "saved_audience_id") {
      ref.audience = readString(spec) ?? ref.audience;
    }
  }

  return Array.from(byIndex.values()).sort((a, b) => a.index - b.index);
}

export function collectAdsetDuplicateRefsFromBundle(
  bundle: CampaignManagePreviewPayload,
): DuplicateAdsetRef[] {
  const sourceCampaignId = resolveSourceCampaignId(bundle);
  const refs = collectAdsetDuplicateRefs(bundle.editable_fields ?? {}, sourceCampaignId);
  const patchIds =
    bundle.campaignDiff?.data.adset_patches
      ?.map((patch) => patch.source_adset_id)
      .filter((id): id is string => Boolean(id)) ?? [];

  if (patchIds.length === 0) return refs;
  return refs.map((ref) => ({
    ...ref,
    source_adset_id: ref.source_adset_id ?? patchIds[ref.index],
  }));
}

export function buildDuplicateAdsetIntentMessage(intent: DuplicateAdsetIntent): string {
  const payload = {
    action: "duplicate_adset_to_campaign",
    source_adset_id: intent.source_adset_id,
    source_campaign_id: intent.source_campaign_id,
    target_campaign_ids: intent.target_campaign_ids,
    number_of_copies: clampDuplicateCopies(intent.number_of_copies),
    include_ads: true,
    new_name_strategy: "legacy_copy_suffix",
  };

  return `Duplicate adset with Agent V2 direct action:\n${JSON.stringify(payload, null, 2)}`;
}
