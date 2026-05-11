import type { ComposerSpec } from "./ComposerForm";
import type { ChatMessage } from "../chat-types";
import type {
  AgentIntent,
  ArtifactKind,
  CampaignManageAdFields,
  CampaignManageAdsetFields,
  CampaignManageCampaignPatch,
  CampaignManagePreviewPayload,
  CampaignManageRiskSummaryEvent,
  ComposerRedirectCampaignRef,
  EditableFieldSpec,
  FieldPath,
  PreviewState,
} from "../global-chat-contract";

export type ComposerIntent = {
  summary: string;
  assumptions: string[];
};

export type ComposerLabels = {
  gameName?: string;
  countryName?: string;
  // Resolved audience display names in the same order as
  // spec.saved_audience_ids. Falls back to raw IDs when omitted.
  audienceNames?: string[];
  // Legacy single-audience label, used when audienceNames isn't provided.
  audienceName?: string;
  creativeName?: string;
  appName?: string;
  pageName?: string;
};

export type ComposerCreateRequest = {
  session_id: string;
  intent: ComposerIntent;
  spec: ComposerSpec;
  // Cross-workspace scope, NIE-34 / Sprint 6 W3. BE handler reads these
  // top-level fields with priority over session-level defaults so a
  // composer mounted from agent redirect targeting a sister workspace
  // can submit against the right ad account.
  workspace_code?: string;
  ad_account_id?: string;
};

export function deriveComposerIntent(spec: ComposerSpec, labels: ComposerLabels = {}): ComposerIntent {
  const gameLabel = labels.gameName ?? spec.game_id;
  const countryLabel = labels.countryName ?? spec.country_codes.join(", ");
  const audienceLabel = labels.audienceName ?? spec.saved_audience_ids.join(", ");
  const creativeLabel = labels.creativeName ?? spec.creative_pack_ids.join(", ");
  const appLabel = labels.appName ?? spec.app_code;
  const pageLabel = labels.pageName ?? spec.page_code;
  const budgetLabel = spec.adset_daily_budgets.map((b) => `$${b}`).join(", ");
  const summary = `CREATE campaign ${spec.objective} · ${gameLabel} · ${countryLabel}`;
  const cboSuffix =
    spec.campaign_daily_budgets && spec.campaign_daily_budgets.length > 0
      ? ` · CBO ${spec.campaign_daily_budgets.map((b) => `$${b}`).join(", ")}`
      : "";
  const restructure = restructureModeLabel(spec.restructure_mode);
  const assumptions = [
    `Adset daily budgets = ${budgetLabel}/day${cboSuffix}`,
    `Optimization goal = ${spec.optimization_goal}`,
    `App = ${appLabel}`,
    `Page = ${pageLabel}`,
    `Saved audiences = ${audienceLabel}`,
    `Creative packs = ${creativeLabel}`,
    ...(restructure ? [`Restructure = ${restructure}`] : []),
    `Status on create = ${spec.status}`,
  ];
  return { summary, assumptions };
}

export function buildComposerCreateBody(
  sessionId: string,
  spec: ComposerSpec,
  labels: ComposerLabels = {},
): ComposerCreateRequest {
  // Lift cross-workspace scope from spec → body top-level so BE picks them
  // up via the dedicated fields rather than fishing inside `spec` (which
  // is reserved for the campaign payload itself).
  const { workspace_code, ad_account_id, ...specWithoutScope } = spec;
  return {
    session_id: sessionId,
    intent: deriveComposerIntent(specWithoutScope as ComposerSpec, labels),
    spec: specWithoutScope as ComposerSpec,
    ...(workspace_code ? { workspace_code } : {}),
    ...(ad_account_id ? { ad_account_id } : {}),
  };
}

export type ComposerSubmitOptions = {
  accessToken?: string;
  signal?: AbortSignal;
  baseUrl?: string;
};

export async function submitComposerCreate(
  body: ComposerCreateRequest,
  options: ComposerSubmitOptions = {},
): Promise<unknown> {
  const base = options.baseUrl ?? process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.accessToken) headers["Authorization"] = `Bearer ${options.accessToken}`;
  const res = await fetch(`${base}/api/v1/preview/create`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: options.signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Composer submit failed (${res.status}): ${formatErrorDetail(detail) || res.statusText}`);
  }
  return res.json();
}

// EDIT path — separate endpoint, separate request shape (diff payload). The
// version split is intentional: composer_redirect EDIT mode is V2-only, while
// CREATE submit still rides the V1 endpoint until that path is deprecated.
export type ComposerEditRequest = {
  session_id: string;
  intent: ComposerIntent;
  campaign_ref: ComposerRedirectCampaignRef;
  patch?: CampaignManageCampaignPatch;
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
  // Cross-workspace scope, NIE-34. Same semantic as ComposerCreateRequest.
  workspace_code?: string;
  ad_account_id?: string;
};

export async function submitComposerEdit(
  body: ComposerEditRequest,
  options: ComposerSubmitOptions = {},
): Promise<unknown> {
  const base = options.baseUrl ?? process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.accessToken) headers["Authorization"] = `Bearer ${options.accessToken}`;
  const res = await fetch(`${base}/api/v2/preview/edit`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: options.signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Composer edit failed (${res.status}): ${formatErrorDetail(detail) || res.statusText}`);
  }
  return res.json();
}

// BE wraps error payloads in two layers: the outer response body is
// { detail: "<string>" } where the string itself may be a JSON blob like
// '{"error": "Permission denied"}', or a validation-errors array. Unwrap
// down to the innermost human-readable message so toast copy stays tight.
function formatErrorDetail(raw: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  let current: unknown = trimmed;
  for (let i = 0; i < 3; i++) {
    if (typeof current !== "string") break;
    try {
      current = JSON.parse(current);
    } catch {
      break;
    }
  }
  if (typeof current === "string") return current;
  if (Array.isArray(current)) {
    return current
      .map((item) => {
        if (!item || typeof item !== "object") return String(item);
        const entry = item as { msg?: string; loc?: unknown[] };
        const loc = Array.isArray(entry.loc) ? entry.loc.join(".") : "";
        return [loc, entry.msg].filter(Boolean).join(": ");
      })
      .join("; ");
  }
  if (current && typeof current === "object") {
    const obj = current as Record<string, unknown>;
    if (typeof obj.error === "string") return obj.error;
    if (typeof obj.detail === "string") return obj.detail;
    if (typeof obj.message === "string") return obj.message;
  }
  return trimmed;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * Best-effort converter from BE's ArtifactOut (REST response of POST
 * /api/v1/preview/create) into the FE-facing CampaignManagePreviewPayload
 * used by the preview pane. Tolerant of field absence because the exact
 * shape is still settling — anything v2-shaped we can find is hoisted,
 * the rest stays undefined.
 */
export function artifactOutToPayload(raw: unknown): CampaignManagePreviewPayload | null {
  const top = asObject(raw);
  if (!top) return null;
  const data = asObject(top.data) ?? {};
  // BE returns BOTH top.artifact_id (art_xxx) and data.preview_id (cmpm_xxx).
  // The chat-flow publish endpoint keys on preview_id, so prefer that — using
  // artifact_id here causes /agent/chat to return preview_not_found on Publish.
  const previewId =
    (typeof data.preview_id === "string" && (data.preview_id as string)) ||
    (typeof top.artifact_id === "string" && top.artifact_id) ||
    "";
  if (!previewId) return null;

  const riskSource = asObject(data.risk_summary);
  let riskSummary: CampaignManageRiskSummaryEvent | undefined;
  if (riskSource) {
    const totalsSource = asObject(riskSource.totals) ?? {};
    riskSummary = {
      kind: "risk_summary",
      preview_id: previewId,
      auto_run_eligible: Boolean(riskSource.auto_run_eligible),
      blocked_reasons: Array.isArray(riskSource.blocked_reasons)
        ? (riskSource.blocked_reasons as string[])
        : [],
      warnings: Array.isArray(riskSource.warnings) ? (riskSource.warnings as string[]) : undefined,
      drift_status: (riskSource.drift_status as CampaignManageRiskSummaryEvent["drift_status"]) ?? "clean",
      threshold_profile: "conservative",
      totals: {
        campaigns: Number(totalsSource.campaigns ?? 0),
        adsets: Number(totalsSource.adsets ?? 0),
        ads: Number(totalsSource.ads ?? 0),
      },
    };
  }

  const editableFields = asObject(data.editable_fields);

  return {
    type: "campaign_manage",
    previewId,
    riskSummary,
    artifact_kind: (top.artifact_kind as ArtifactKind) ?? (data.artifact_kind as ArtifactKind) ?? undefined,
    preview_state: (top.preview_state as PreviewState) ?? (data.preview_state as PreviewState) ?? undefined,
    revision: typeof top.revision === "number"
      ? top.revision
      : typeof data.revision === "number"
        ? (data.revision as number)
        : undefined,
    parent_preview_id:
      typeof top.parent_version_id === "string"
        ? (top.parent_version_id as string)
        : null,
    agent_intent: asObject(data.agent_intent) as AgentIntent | undefined,
    editable_fields: editableFields
      ? (editableFields as Record<FieldPath, EditableFieldSpec>)
      : undefined,
  };
}

export type ComposerTurn = {
  user: ChatMessage;
  assistant: ChatMessage;
};

/**
 * Build a synthetic user+assistant message pair that reflects a completed
 * composer submit into the chat thread. Keeps the chat pane from sticking
 * on Welcome state and gives the agent an in-history record for any
 * follow-up turn.
 */
type AxisMode = "single" | "vary_audience" | "vary_budget" | "matrix";

function deriveAxisMode(M: number, P: number): AxisMode {
  if (M <= 1 && P <= 1) return "single";
  if (M === 1) return "vary_audience";
  if (P === 1) return "vary_budget";
  return "matrix";
}

function axisModeLabel(mode: AxisMode): string {
  switch (mode) {
    case "vary_audience": return "vary audience";
    case "vary_budget": return "vary budget";
    case "matrix": return "matrix";
    case "single": return "single";
  }
}

function restructureModeLabel(mode: ComposerSpec["restructure_mode"]): string | null {
  switch (mode) {
    case "A": return "Split by Adset";
    case "B": return "Split by Ad Group";
    default: return null;
  }
}

function allSlotsIdentical(slots: string[][]): boolean {
  if (slots.length <= 1) return true;
  const fingerprint = (codes: string[]) => codes.slice().sort().join("|");
  const first = fingerprint(slots[0]);
  return slots.every((s) => fingerprint(s) === first);
}

export function buildComposerTurn(
  spec: ComposerSpec,
  labels: ComposerLabels,
  artifactId: string,
): ComposerTurn {
  const gameLabel = labels.gameName ?? spec.game_id;
  const countryLabel = labels.countryName ?? spec.country_codes.join(", ");
  const appLabel = labels.appName ?? spec.app_code;
  const pageLabel = labels.pageName ?? spec.page_code;
  // Recap pairs each display name with its raw code/id (when both available)
  // so an agent re-parsing the message — or a user copy-pasting it into a
  // fresh chat — can reconstruct the spec without a catalog lookup. Falls
  // back to the raw value if the resolved label is missing.
  const audienceNameByIndex =
    labels.audienceNames ??
    (labels.audienceName ? [labels.audienceName] : []);
  const audienceLabels = spec.saved_audience_ids.map((id, i) => {
    const name = audienceNameByIndex[i];
    return name && name !== id ? `${name} (${id})` : id;
  });
  const creativeLabels = spec.creative_pack_ids;

  // Cartesian fanout count + total daily spend (BE pairs adset_daily_budgets ×
  // saved_audience_ids row-major, so each adset spends budget[bi] regardless
  // of audience). Total = sum(budgets) × P.
  const M = spec.adset_daily_budgets.length;
  const P = spec.saved_audience_ids.length;
  const adsetCount = M * P;
  const budgetSum = spec.adset_daily_budgets.reduce((s, b) => s + b, 0);
  const totalDailyBudget = budgetSum * P;
  const axisMode = deriveAxisMode(M, P);
  const restructure = restructureModeLabel(spec.restructure_mode);

  const budgetLine =
    M === 1
      ? `$${spec.adset_daily_budgets[0]}/day per adset`
      : `${spec.adset_daily_budgets.map((b) => `$${b}`).join(" · ")} · $${totalDailyBudget}/day total`;

  const adsetWord = adsetCount === 1 ? "adset" : "adsets";
  const headline = "Composer · CREATE";
  const subheadline = `${gameLabel} · ${countryLabel} · ${adsetCount} ${adsetWord} · $${totalDailyBudget}/day total`;

  const audienceLines =
    audienceLabels.length === 1
      ? [`• Audience: ${audienceLabels[0]}`]
      : ["• Audiences:", ...audienceLabels.map((name) => `   – ${name}`)];

  // Adset section opens with the mode breakdown when there's a real fanout
  // (M*P > 1). For the trivial 1×1 case the mode line is redundant — skip it.
  const adsetBullets = [
    ...(axisMode !== "single" ? [`• Mode: ${axisModeLabel(axisMode)} (${M} budget × ${P} audience)`] : []),
    `• Daily budget: ${budgetLine}`,
    ...audienceLines,
  ];

  // CREATIVES header annotates whether the same codes apply to every slot
  // ("shared") or each slot has its own pick. Detected from spec rather than
  // from a UI flag so the recap stays accurate even if BE rewrote slots.
  const slots = spec.asset_codes_per_adset ?? [];
  const creativeMode =
    slots.length > 1 && allSlotsIdentical(slots) ? " · shared across all adsets"
    : slots.length > 1 ? " · per-adset"
    : "";
  const creativeLines =
    creativeLabels.length === 1
      ? [`• ${creativeLabels[0]}`]
      : creativeLabels.map((c) => `• ${c}`);

  const userContent = [
    headline,
    subheadline,
    "",
    "CAMPAIGN",
    `• Game: ${gameLabel} (${spec.game_id})`,
    `• Market: ${countryLabel} (${spec.country_codes.join(", ")})`,
    `• App: ${appLabel}${appLabel !== spec.app_code ? ` (${spec.app_code})` : ""}`,
    `• Page: ${pageLabel}${pageLabel !== spec.page_code ? ` (${spec.page_code})` : ""}`,
    `• Objective: ${spec.objective}`,
    `• Optimization: ${spec.optimization_goal}`,
    ...(restructure ? [`• Restructure: ${restructure}`] : []),
    `• Status: ${spec.status}`,
    "",
    `ADSETS (${adsetCount})`,
    ...adsetBullets,
    "",
    `CREATIVES (${creativeLabels.length}${creativeMode})`,
    ...creativeLines,
  ].join("\n");

  const user: ChatMessage = {
    role: "user",
    content: userContent,
    isStreaming: false,
  };
  const assistant: ChatMessage = {
    role: "assistant",
    content: `Đã build preview \`${artifactId}\`. Anh muốn chỉnh gì hoặc hỏi thêm về preview này không?`,
    isStreaming: false,
  };
  return { user, assistant };
}
