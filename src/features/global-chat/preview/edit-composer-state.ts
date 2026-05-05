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

// BE persists budgets in cents (1000 = $10); FE form works in dollars.
const centsToDollars = (cents: number | undefined): number => Math.round((cents ?? 0)) / 100;

export function mapRedirectToEditSeed(redirect: ComposerRedirect): EditComposerSeed | null {
  if (redirect.mode !== "EDIT" || !redirect.campaign_ref || !redirect.prefilled.current_state) {
    return null;
  }
  const cs = redirect.prefilled.current_state;
  const campaignId = cs.campaign_platform_id ?? cs.campaign_id;
  if (!campaignId || !Array.isArray(cs.adsets)) return null;
  return {
    campaignRef: redirect.campaign_ref,
    intent: { summary: redirect.intent_summary, reason: redirect.reason },
    state: {
      original: cs,
      campaign: {
        name: cs.campaign_name ?? "",
        status: cs.status,
        daily_budget: centsToDollars(cs.daily_budget ?? cs.total_daily_budget),
      },
      adsets: Object.fromEntries(
        cs.adsets.map((a) => [
          a.adset_id,
          {
            status: a.status,
            daily_budget: centsToDollars(a.daily_budget),
            optimization_goal: a.optimization_goal,
            saved_audience_id: a.saved_audience_id ?? null,
          },
        ]),
      ),
      ads: Object.fromEntries(
        (cs.ads ?? []).map((a) => [
          a.ad_id,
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
// Budget fields convert dollars → cents on emit so the wire-payload uses BE
// persistence unit; original snapshot is read in cents and divided in the
// seed mapper, so comparison happens in dollars on the form side.
const dollarsToCents = (dollars: number): number => Math.round(dollars * 100);

function diffCampaign(
  original: ComposerCurrentState,
  current: EditCampaignFields,
): CampaignManageCampaignPatch | undefined {
  const out: CampaignManageCampaignPatch = {};
  const origName = original.campaign_name ?? "";
  const origBudgetDollars = (original.daily_budget ?? original.total_daily_budget ?? 0) / 100;
  if (current.name !== origName) out.name = current.name;
  if (current.status !== original.status) out.status = current.status;
  if (current.daily_budget !== origBudgetDollars) out.daily_budget = dollarsToCents(current.daily_budget);
  return Object.keys(out).length > 0 ? out : undefined;
}

function diffAdset(
  original: ComposerCurrentState["adsets"][number],
  current: EditAdsetFields,
): CampaignManageAdsetFields | undefined {
  const out: CampaignManageAdsetFields = {};
  if (current.status !== original.status) out.status = current.status;
  const origBudgetDollars = original.daily_budget / 100;
  if (current.daily_budget !== origBudgetDollars) out.daily_budget = dollarsToCents(current.daily_budget);
  if (current.optimization_goal !== original.optimization_goal) out.optimization_goal = current.optimization_goal;
  // saved_audience_id null → no change in patch (null = "no audience" placeholder).
  // Only emit when both sides string and differ, or original null + current set.
  if ((current.saved_audience_id ?? null) !== (original.saved_audience_id ?? null)) {
    if (current.saved_audience_id) out.saved_audience_id = current.saved_audience_id;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function diffAd(
  original: NonNullable<ComposerCurrentState["ads"]>[number],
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
  const campaign_patch = diffCampaign(state.original, state.campaign);
  const adset_patches = state.original.adsets
    .map((orig) => {
      const fields = diffAdset(orig, state.adsets[orig.adset_id]);
      return fields
        ? { source_adset_id: orig.adset_id, action: "update" as const, fields }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);
  const ad_patches = (state.original.ads ?? [])
    .map((orig) => {
      const fields = diffAd(orig, state.ads[orig.ad_id]);
      return fields
        ? { source_ad_id: orig.ad_id, action: "update" as const, fields }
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
  const c = diffCampaign(state.original, state.campaign) ? 1 : 0;
  const a = state.original.adsets.filter((o) => diffAdset(o, state.adsets[o.adset_id])).length;
  const d = (state.original.ads ?? []).filter((o) => diffAd(o, state.ads[o.ad_id])).length;
  return c + a + d;
}

// Field-level helpers exposed for diff highlighting in the form. Renders the
// "was: <original>" hint when a single field differs, even if other fields
// in the same row haven't changed.
export function isCampaignFieldChanged(
  state: EditComposerState,
  field: keyof EditCampaignFields,
): boolean {
  if (field === "name") return state.campaign.name !== (state.original.campaign_name ?? "");
  if (field === "status") return state.campaign.status !== state.original.status;
  if (field === "daily_budget") {
    const origDollars = (state.original.daily_budget ?? state.original.total_daily_budget ?? 0) / 100;
    return state.campaign.daily_budget !== origDollars;
  }
  return false;
}

export function isAdsetFieldChanged(
  state: EditComposerState,
  adsetId: string,
  field: keyof EditAdsetFields,
): boolean {
  const orig = state.original.adsets.find((a) => a.adset_id === adsetId);
  if (!orig) return false;
  const cur = state.adsets[adsetId];
  if (!cur) return false;
  if (field === "daily_budget") return cur.daily_budget !== orig.daily_budget / 100;
  if (field === "saved_audience_id") return (cur.saved_audience_id ?? null) !== (orig.saved_audience_id ?? null);
  return cur[field] !== orig[field];
}

export function isAdFieldChanged(
  state: EditComposerState,
  adId: string,
  field: keyof EditAdFields,
): boolean {
  const orig = state.original.ads?.find((a) => a.ad_id === adId);
  if (!orig) return false;
  if (field === "creative_ref") {
    return state.ads[adId]?.creative_ref !== (orig.creative_ref?.code ?? "");
  }
  return state.ads[adId]?.[field] !== orig[field];
}
