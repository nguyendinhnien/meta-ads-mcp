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
  removed_adset_ids: string[];
  removed_ad_ids: string[];
};

export type EditComposerSeed = {
  campaignRef: ComposerRedirectCampaignRef;
  intent: { summary: string; reason: string };
  state: EditComposerState;
  // Cross-workspace scope lifted from composer_redirect.prefilled so the
  // edit submit can target the right workspace even when it differs from the
  // session's URL query params.
  workspaceCode?: string;
  adAccountId?: string;
};

function readOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function resolveRedirectScope(redirect: ComposerRedirect): {
  workspaceCode?: string;
  adAccountId?: string;
} {
  const prefilledWorkspace = readOptionalString(redirect.prefilled.workspace_code);
  const prefilledAd = readOptionalString(redirect.prefilled.ad_account_id);
  if (prefilledWorkspace && prefilledAd) {
    return { workspaceCode: prefilledWorkspace, adAccountId: prefilledAd };
  }

  const cs = asObject(redirect.prefilled.current_state);
  const csCampaign = asObject(cs?.campaign);
  const ownerScope =
    asObject((redirect.prefilled as Record<string, unknown>).owner_scope)
    ?? asObject(cs?.owner_scope)
    ?? asObject(csCampaign?.owner_scope);
  const csSourceRef = asObject(cs?.source_ref) ?? asObject(csCampaign?.source_ref);

  const workspaceCode =
    prefilledWorkspace
    ?? readOptionalString(ownerScope?.workspace_code)
    ?? readOptionalString(cs?.workspace_code)
    ?? readOptionalString(csCampaign?.workspace_code)
    ?? readOptionalString(csSourceRef?.workspace_code);
  const adAccountId =
    prefilledAd
    ?? readOptionalString(ownerScope?.ad_account_id)
    ?? readOptionalString(cs?.ad_account_id)
    ?? readOptionalString(csCampaign?.ad_account_id)
    ?? readOptionalString(csSourceRef?.ad_account_id)
    ?? readOptionalString(cs?.source_ad_account_id)
    ?? readOptionalString(csCampaign?.source_ad_account_id);

  return { workspaceCode, adAccountId };
}

// BE Sprint 6 W2 dispatch promised the snapshot in the `current_state.{
// campaign:{}, adsets[], ads[] }` shape with budgets in dollars (float) per
// the BE↔FE↔LLM Option 2 contract — BE converts dollars↔cents only at the
// PHP queue boundary, so FE reads dollars verbatim.
// In practice the agent currently emits a flat shape (campaign fields at the
// top level, adset_id/adset_name keys, ads sometimes missing). The normalizer
// accepts either shape and returns the spec-correct one so downstream code
// only deals with the documented contract — easy to remove once BE aligns.
function normalizeCurrentState(raw: unknown): ComposerCurrentState | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  // Spec shape: nested `campaign` object. ABO campaigns return
  // daily_budget=0 + total_daily_budget>0 (budget lives on adsets); CBO
  // campaigns return daily_budget>0. Surface whichever is non-zero so the
  // form has a number to display either way.
  if (obj.campaign && typeof obj.campaign === "object") {
    const c = obj.campaign as Record<string, unknown>;
    const cName = typeof c.name === "string"
      ? c.name
      : typeof c.campaign_name === "string"
        ? c.campaign_name
        : "";
    const cStatus = (c.status === "PAUSED" ? "PAUSED" : "ACTIVE") as CampaignManageStatus;
    const cObjective = typeof c.objective === "string" ? c.objective : null;
    const cDailyRaw = typeof c.daily_budget === "number" ? c.daily_budget : 0;
    const cTotalRaw = typeof c.total_daily_budget === "number" ? c.total_daily_budget : 0;
    // ABO when campaign-level budget is 0 but children sum to non-zero.
    const cMode: "ABO" | "CBO" = cDailyRaw === 0 && cTotalRaw > 0 ? "ABO" : "CBO";
    const cDailyDollars = cDailyRaw || cTotalRaw;
    const adsetsArr = Array.isArray(obj.adsets) ? (obj.adsets as Array<Record<string, unknown>>) : [];
    const adsArr = Array.isArray(obj.ads) ? (obj.ads as Array<Record<string, unknown>>) : [];
    return {
      campaign: { name: cName, status: cStatus, daily_budget: cDailyDollars, objective: cObjective, budget_mode: cMode },
      adsets: adsetsArr.map((a) => ({
        id: String(a.id ?? a.adset_id ?? ""),
        name: String(a.name ?? a.adset_name ?? ""),
        status: (a.status === "PAUSED" ? "PAUSED" : "ACTIVE") as CampaignManageStatus,
        daily_budget: typeof a.daily_budget === "number" ? a.daily_budget : 0,
        optimization_goal: String(a.optimization_goal ?? ""),
        saved_audience_id: typeof a.saved_audience_id === "string" ? a.saved_audience_id : null,
      })),
      ads: adsArr.map((a) => ({
        id: String(a.id ?? a.ad_id ?? ""),
        adset_id: String(a.adset_id ?? ""),
        name: String(a.name ?? a.ad_name ?? ""),
        status: (a.status === "PAUSED" ? "PAUSED" : "ACTIVE") as CampaignManageStatus,
        creative_ref:
          a.creative_ref && typeof a.creative_ref === "object"
            ? (a.creative_ref as { code: string; type?: string })
            : null,
        text_payload:
          a.text_payload && typeof a.text_payload === "object"
            ? (a.text_payload as Record<string, unknown>)
            : null,
      })),
    };
  }

  // Legacy/flat BE emission: campaign fields at top level.
  const name = typeof obj.campaign_name === "string" ? obj.campaign_name : "";
  const status = (obj.status === "PAUSED" ? "PAUSED" : "ACTIVE") as CampaignManageStatus;
  const objective = typeof obj.objective === "string" ? obj.objective : null;
  const dailyRaw = typeof obj.daily_budget === "number" ? obj.daily_budget : 0;
  const totalRaw = typeof obj.total_daily_budget === "number" ? obj.total_daily_budget : 0;
  const budgetMode: "ABO" | "CBO" = dailyRaw === 0 && totalRaw > 0 ? "ABO" : "CBO";
  const dailyBudget = dailyRaw || totalRaw;

  const rawAdsets = Array.isArray(obj.adsets) ? (obj.adsets as Array<Record<string, unknown>>) : [];
  const adsets: ComposerCurrentState["adsets"] = rawAdsets.map((a) => ({
    id: String(a.id ?? a.adset_id ?? ""),
    name: String(a.name ?? a.adset_name ?? ""),
    status: (a.status === "PAUSED" ? "PAUSED" : "ACTIVE") as CampaignManageStatus,
    daily_budget: typeof a.daily_budget === "number" ? a.daily_budget : 0,
    optimization_goal: String(a.optimization_goal ?? ""),
    saved_audience_id: typeof a.saved_audience_id === "string" ? a.saved_audience_id : null,
  }));

  const rawAds = Array.isArray(obj.ads) ? (obj.ads as Array<Record<string, unknown>>) : [];
  const ads: ComposerCurrentState["ads"] = rawAds.map((a) => ({
    id: String(a.id ?? a.ad_id ?? ""),
    adset_id: String(a.adset_id ?? a.parent_adset_id ?? ""),
    name: String(a.name ?? a.ad_name ?? ""),
    status: (a.status === "PAUSED" ? "PAUSED" : "ACTIVE") as CampaignManageStatus,
    creative_ref:
      a.creative_ref && typeof a.creative_ref === "object"
        ? (a.creative_ref as { code: string; type?: string })
        : null,
    text_payload:
      a.text_payload && typeof a.text_payload === "object"
        ? (a.text_payload as Record<string, unknown>)
        : null,
  }));

  return {
    campaign: { name, status, daily_budget: dailyBudget, objective, budget_mode: budgetMode },
    adsets,
    ads,
  };
}

export function mapRedirectToEditSeed(redirect: ComposerRedirect): EditComposerSeed | null {
  if (redirect.mode !== "EDIT" || !redirect.campaign_ref || !redirect.prefilled.current_state) {
    return null;
  }
  const cs = normalizeCurrentState(redirect.prefilled.current_state);
  if (!cs) return null;
  const redirectScope = resolveRedirectScope(redirect);
  return {
    campaignRef: redirect.campaign_ref,
    intent: { summary: redirect.intent_summary, reason: redirect.reason },
    workspaceCode: redirectScope.workspaceCode,
    adAccountId: redirectScope.adAccountId,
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
            saved_audience_id: a.saved_audience_id ?? null,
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
      removed_adset_ids: [],
      removed_ad_ids: [],
    },
  };
}

// Pick only fields whose value differs from the original snapshot. Returns
// undefined when nothing changed so callers can drop the patch entirely.
// Budget fields stay in dollars (float) throughout BE↔FE↔LLM per the
// composer contract; BE handles the dollars↔cents conversion at the single
// PHP queue boundary, so FE never multiplies.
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
  // saved_audience_id null → no change (null = "no audience" placeholder).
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
      if (state.removed_adset_ids.includes(orig.id)) {
        return { source_adset_id: orig.id, action: "remove" as const };
      }
      const fields = diffAdset(orig, state.adsets[orig.id]);
      return fields
        ? { source_adset_id: orig.id, action: "update" as const, fields }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);
  const ad_patches = state.original.ads
    .map((orig) => {
      if (state.removed_ad_ids.includes(orig.id)) {
        return { source_ad_id: orig.id, action: "remove" as const };
      }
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
  const a = state.original.adsets.filter((o) =>
    state.removed_adset_ids.includes(o.id) || diffAdset(o, state.adsets[o.id]),
  ).length;
  const d = state.original.ads.filter((o) =>
    state.removed_ad_ids.includes(o.id) || diffAd(o, state.ads[o.id]),
  ).length;
  return c + a + d;
}

// Field-level helpers exposed for diff highlighting in the form.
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
  if (state.removed_adset_ids.includes(adsetId)) return true;
  const cur = state.adsets[adsetId];
  if (!cur) return false;
  if (field === "saved_audience_id") {
    return (cur.saved_audience_id ?? null) !== (orig.saved_audience_id ?? null);
  }
  return cur[field] !== orig[field];
}

export function isAdFieldChanged(
  state: EditComposerState,
  adId: string,
  field: keyof EditAdFields,
): boolean {
  const orig = state.original.ads.find((a) => a.id === adId);
  if (!orig) return false;
  if (state.removed_ad_ids.includes(adId)) return true;
  if (field === "creative_ref") {
    return state.ads[adId]?.creative_ref !== (orig.creative_ref?.code ?? "");
  }
  return state.ads[adId]?.[field] !== orig[field];
}
