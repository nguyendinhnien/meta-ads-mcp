import type {
  CampaignManageAdFields,
  CampaignManageAdsetFields,
  CampaignManageCampaignPatch,
  CampaignManageEditOperation,
  CampaignManageStatus,
  ComposerCurrentState,
  ComposerRedirect,
  ComposerRedirectCampaignRef,
} from "../global-chat-contract";

// Per-row editable shape — keys mirror CampaignManageAdsetFields / AdFields
// but stored as required (non-optional) values so the form always has a
// concrete value to render. Diff is computed against `original` to decide
// what to actually send back to BE.

export type EditCampaignFields = {
  name: string;
  status: CampaignManageStatus;
  daily_budget: number;
};

export type EditAdsetFields = {
  status: CampaignManageStatus;
  daily_budget: number;
  optimization_goal: string;
  saved_audience_id: string | null;
};

export type EditAdFields = {
  status: CampaignManageStatus;
  creative_ref: string;
  text_payload: Record<string, unknown> | null;
};

export type EditComposerState = {
  original: ComposerCurrentState;
  campaign: EditCampaignFields;
  adsets: Record<string, EditAdsetFields>;
  ads: Record<string, EditAdFields>;
};

export type EditComposerSeed = {
  campaignRef: ComposerRedirectCampaignRef;
  intent: { summary: string; reason: string };
  state: EditComposerState;
};

export function mapRedirectToEditSeed(redirect: ComposerRedirect): EditComposerSeed | null {
  if (redirect.mode !== "EDIT" || !redirect.campaign_ref || !redirect.prefilled.current_state) {
    return null;
  }
  const cs = redirect.prefilled.current_state;
  return {
    campaignRef: redirect.campaign_ref,
    intent: { summary: redirect.intent_summary, reason: redirect.reason },
    state: {
      original: cs,
      campaign: {
        name: cs.campaign.name,
        status: cs.campaign.status,
        daily_budget: cs.campaign.daily_budget,
      },
      adsets: Object.fromEntries(
        cs.adsets.map((a) => [
          a.id,
          {
            status: a.status,
            daily_budget: a.daily_budget,
            optimization_goal: a.optimization_goal,
            saved_audience_id: a.saved_audience_id,
          },
        ]),
      ),
      ads: Object.fromEntries(
        cs.ads.map((a) => [
          a.id,
          {
            status: a.status,
            creative_ref: a.creative_ref?.code ?? "",
            text_payload: a.text_payload ?? null,
          },
        ]),
      ),
    },
  };
}

// Pick only fields whose value differs from the original snapshot. Returns
// undefined when nothing changed so callers can drop the patch entirely.
function diffCampaign(
  original: ComposerCurrentState["campaign"],
  current: EditCampaignFields,
): CampaignManageCampaignPatch | undefined {
  const out: CampaignManageCampaignPatch = {};
  if (current.name !== original.name) out.name = current.name;
  if (current.status !== original.status) out.status = current.status;
  if (current.daily_budget !== original.daily_budget) out.daily_budget = current.daily_budget;
  return Object.keys(out).length > 0 ? out : undefined;
}

function diffAdset(
  original: ComposerCurrentState["adsets"][number],
  current: EditAdsetFields,
): CampaignManageAdsetFields | undefined {
  const out: CampaignManageAdsetFields = {};
  if (current.status !== original.status) out.status = current.status;
  if (current.daily_budget !== original.daily_budget) out.daily_budget = current.daily_budget;
  if (current.optimization_goal !== original.optimization_goal) out.optimization_goal = current.optimization_goal;
  // saved_audience_id null → no change in patch (null = "no audience" placeholder).
  // Only emit when both sides string and differ, or original null + current set.
  if ((current.saved_audience_id ?? null) !== (original.saved_audience_id ?? null)) {
    if (current.saved_audience_id) out.saved_audience_id = current.saved_audience_id;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function diffAd(
  original: ComposerCurrentState["ads"][number],
  current: EditAdFields,
): CampaignManageAdFields | undefined {
  const out: CampaignManageAdFields = {};
  if (current.status !== original.status) out.status = current.status;
  const origCode = original.creative_ref?.code ?? "";
  if (current.creative_ref !== origCode && current.creative_ref) {
    out.creative_ref = current.creative_ref;
  }
  // text_payload diff — shallow JSON comparison. Skip when both null/undefined.
  const origPayload = original.text_payload ?? null;
  const curPayload = current.text_payload ?? null;
  if (JSON.stringify(origPayload) !== JSON.stringify(curPayload) && curPayload) {
    out.text_payload = curPayload;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function toEditOperation(
  state: EditComposerState,
  sourceCampaignId: string,
): CampaignManageEditOperation {
  const campaign_patch = diffCampaign(state.original.campaign, state.campaign);
  const adset_patches = state.original.adsets
    .map((orig) => {
      const fields = diffAdset(orig, state.adsets[orig.id]);
      return fields
        ? { source_adset_id: orig.id, action: "update" as const, fields }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);
  const ad_patches = state.original.ads
    .map((orig) => {
      const fields = diffAd(orig, state.ads[orig.id]);
      return fields
        ? { source_ad_id: orig.id, action: "update" as const, fields }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  return {
    op: "campaign_bundle.edit",
    source_campaign_id: sourceCampaignId,
    ...(campaign_patch ? { campaign_patch } : {}),
    ...(adset_patches.length ? { adset_patches } : {}),
    ...(ad_patches.length ? { ad_patches } : {}),
  };
}

// Total number of changed slots — used to drive Submit button label
// ("Submit edit (N changes)") and the disabled-when-empty guard.
export function changeCount(state: EditComposerState): number {
  const c = diffCampaign(state.original.campaign, state.campaign) ? 1 : 0;
  const a = state.original.adsets.filter((o) => diffAdset(o, state.adsets[o.id])).length;
  const d = state.original.ads.filter((o) => diffAd(o, state.ads[o.id])).length;
  return c + a + d;
}

// Field-level helpers exposed for diff highlighting in the form. Renders the
// "was: <original>" hint when a single field differs, even if other fields
// in the same row haven't changed.
export function isCampaignFieldChanged(
  state: EditComposerState,
  field: keyof EditCampaignFields,
): boolean {
  return state.campaign[field] !== state.original.campaign[field];
}

export function isAdsetFieldChanged(
  state: EditComposerState,
  adsetId: string,
  field: keyof EditAdsetFields,
): boolean {
  const orig = state.original.adsets.find((a) => a.id === adsetId);
  if (!orig) return false;
  return state.adsets[adsetId]?.[field] !== orig[field];
}

export function isAdFieldChanged(
  state: EditComposerState,
  adId: string,
  field: keyof EditAdFields,
): boolean {
  const orig = state.original.ads.find((a) => a.id === adId);
  if (!orig) return false;
  if (field === "creative_ref") {
    return state.ads[adId]?.creative_ref !== (orig.creative_ref?.code ?? "");
  }
  return state.ads[adId]?.[field] !== orig[field];
}
