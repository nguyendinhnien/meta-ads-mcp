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

export type CampaignManageRiskSummaryEvent = {
  kind: "risk_summary";
  preview_id: string;
  auto_run_eligible: boolean;
  blocked_reasons: string[];
  warnings?: string[];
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
  queue_url?: string;
  workspace_code?: string;
  ad_account_id?: string;
  stats: Record<string, unknown>;
  approval_state: string;
  data?: Record<string, unknown> & { audit?: CampaignManageAudit };
};

export type CampaignManageAgentInterpretationEvent = {
  kind: "agent_interpretation";
  preview_id: string;
  data: {
    summary: string;
    parsed_fields: Array<{
      label: string;
      value: string;
      confidence: "certain" | "assumed";
    }>;
    missing_info: Array<{
      field: string;
      default_used?: string;
      question?: string;
    }>;
  };
};

export type CampaignManageReasoningBundleEvent = {
  kind: "reasoning_bundle";
  preview_id: string;
  data: {
    entries: Array<{
      ref: {
        kind: "campaign" | "adset" | "ad" | "field";
        id: string;
        field?: string;
      };
      text: string;
      source_turn_index?: number;
    }>;
  };
};

// --- PRD-03 v2.4 artifact v2 shape ---

export type PreviewState = "proposed" | "editing" | "validated" | "locked";

export type ArtifactKind = "create_preview" | "edit_preview" | "duplicate_preview" | "list_preview";

// Compact campaign row carried by `list_preview` artifacts. Sized for the
// ~400px preview pane — name truncates two lines, secondary stats fit in one
// metric row. Server is the source of truth; FE never reshapes / sorts.
//
// `insights` is filled by BE merging get_campaign_performance_list output for
// the agent-chosen date window. All metric fields optional so partial data
// (or windows with no spend yet) still parses. FE renders installs + CPI
// compact; spend / ctr are exposed for future expanded views.
export type CampaignListRow = {
  id: string;
  /** Internal campaign slug — used to build Campaign Manage deeplinks. */
  campaign_code?: string;
  // Optional row-level scope for mixed-tenant list payloads. Single-tenant
  // lists can omit this and rely on list_filters_applied workspace/ad pair.
  // BE v2 may send ad_account_id without workspace_code; FE resolves owner
  // workspace via /auth/me scope.ad_account_to_workspaces precedence.
  scope?: {
    workspace_code?: string;
    ad_account_id?: string;
  };
  name: string;
  status: "ACTIVE" | "PAUSED" | "ARCHIVED";
  objective?: string;
  daily_budget?: {
    amount: number;
    currency: string;
    // BE annotation per Sprint-6 W2: "campaign" = CBO (budget owned at the
    // campaign level), "adset_sum" = ABO (campaign-level null, this number
    // is the sum across child adsets). Older BE responses may omit source —
    // FE treats undefined as "render amount, no badge".
    source?: "campaign" | "adset_sum";
  };
  insights?: {
    date_from: string;        // "YYYY-MM-DD"
    date_to: string;
    spend?: number;
    installs?: number;
    ctr?: number;             // percentage 0-100
    cpi?: number;
    currency?: string;        // for spend / cpi formatting
  };
  updated_at?: string;
};

export type CampaignListScopeMode = "single_tenant" | "multi_tenant";

export type CampaignListFiltersApplied = {
  // Canonical tenant scope for single-tenant list payloads. Historically
  // optional for backward compatibility, but new BE emitters SHOULD include
  // both fields when scope_mode is absent or "single_tenant".
  workspace_code?: string;
  ad_account_id?: string;
  // Scope metadata for list payloads that may aggregate rows from multiple
  // workspace/ad-account sources.
  scope_mode?: CampaignListScopeMode;
  scope_set?: Array<{
    workspace_code: string;
    ad_account_id: string;
  }>;
  status?: "active" | "paused" | "archived" | "all";
  date_from?: string;
  date_to?: string;
  search?: string;
  // Pagination cursor + page size echoed back from BE so FE can render
  // "Page X of Y" + disable Prev when offset===0.
  offset?: number;
  limit?: number;
};

export type FieldPath = string;

export type AgentIntentSource =
  | "user_brief"
  | "composer_form"
  | "source_campaign"
  | "duplicate_source";

export type AgentIntentAmbiguity = {
  field: string;
  question: string;
  options?: string[];
};

export type AgentIntent = {
  summary: string;
  assumptions: string[];
  source: AgentIntentSource;
  last_updated_at?: string;
  ambiguities?: AgentIntentAmbiguity[];
};

export type FieldWidgetType = "text" | "number" | "toggle" | "locked_display";

export type EditableFieldValidation = {
  kind?: "positive_int" | "length_le_600" | "11-token" | string;
  min?: number;
  max?: number;
};

export type EditableFieldSpec = {
  edit_widget: FieldWidgetType;
  lock_reason?: "structural_field" | "edit_via_chat" | "auto_generated";
  agent_suggested_value: unknown;
  validation?: EditableFieldValidation;
  // defense-in-depth: BE v2 contract does not emit these, but legacy
  // artifacts or future min/max passthrough may still surface them.
  current_value?: unknown;
  number_min?: number;
  number_max?: number;
  number_step?: number;
  text_max_length?: number;
  toggle_labels?: { on: string; off: string };
  locked_display_current?: string;
};

// Carries PRD-03 v2.4 artifact metadata (editable_fields, agent_intent,
// artifact_kind, preview_state, revision, parent_preview_id) out of a raw
// BE preview bundle so the receipt-style preview pane has something to
// render. Each field is optional; merge spreads whatever is present.
export type CampaignManageArtifactMetaEvent = {
  kind: "artifact_meta";
  preview_id: string;
  artifact_kind?: ArtifactKind;
  preview_state?: PreviewState;
  revision?: number;
  parent_preview_id?: string | null;
  agent_intent?: AgentIntent;
  editable_fields?: Record<FieldPath, EditableFieldSpec>;
  ui_action?: CampaignManageUiAction;
  campaign_platform_id?: string;
  campaign_code?: string;
};

export type CampaignManageUiAction = {
  type: string;
  source?: Record<string, unknown>;
  campaign_query?: Record<string, unknown>;
  [key: string]: unknown;
};

// SSE event for `chat_first_list_campaigns` tool result. Pairs with
// artifact_meta event (artifact_kind = "list_preview") — this carries the
// row data, that one carries agent_intent / preview_state / revision.
export type CampaignManageListPreviewEvent = {
  kind: "list_preview";
  preview_id: string;
  rows: CampaignListRow[];
  total_count: number;
  truncated: boolean;
  // BE-computed pagination cursor: true when offset + rows.length < total_count.
  // FE uses this directly to disable Next button instead of recomputing.
  has_more: boolean;
  filters_applied?: CampaignListFiltersApplied;
};

export type CampaignManagePreviewEvent =
  | CampaignManageRiskSummaryEvent
  | CampaignManageCampaignDiffEvent
  | CampaignManageExecutionPlanEvent
  | CampaignManageQueueResultEvent
  | CampaignManageAgentInterpretationEvent
  | CampaignManageReasoningBundleEvent
  | CampaignManageArtifactMetaEvent
  | CampaignManageListPreviewEvent;

export type CampaignManagePreviewPayload = {
  type: "campaign_manage";
  previewId: string;
  campaign_platform_id?: string;
  campaign_code?: string;
  // legacy bundle pieces (unchanged)
  riskSummary?: CampaignManageRiskSummaryEvent;
  campaignDiff?: CampaignManageCampaignDiffEvent;
  executionPlan?: CampaignManageExecutionPlanEvent;
  queueResult?: CampaignManageQueueResultEvent;
  agentInterpretation?: CampaignManageAgentInterpretationEvent;
  reasoningBundle?: CampaignManageReasoningBundleEvent;
  // PRD-03 v2.4 fields (optional so pre-A2 artifacts still parse)
  artifact_kind?: ArtifactKind;
  preview_state?: PreviewState;
  revision?: number;
  parent_preview_id?: string | null;
  agent_intent?: AgentIntent;
  editable_fields?: Record<FieldPath, EditableFieldSpec>;
  ui_action?: CampaignManageUiAction;
  // List-artifact fields — populated when artifact_kind === "list_preview".
  // Single struct keeps the storage map uniform; ChatPreviewPane dispatches
  // to ChatPreviewList based on artifact_kind so single-campaign components
  // never observe these. Always optional so manage-preview parsers ignore.
  list_rows?: CampaignListRow[];
  list_total_count?: number;
  list_truncated?: boolean;
  list_has_more?: boolean;
  list_filters_applied?: CampaignListFiltersApplied;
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

  switch (incoming.kind) {
    case "risk_summary":
      return { ...base, riskSummary: incoming };
    case "campaign_diff":
      return { ...base, campaignDiff: incoming };
    case "execution_plan":
      return { ...base, executionPlan: incoming };
    case "queue_result":
      return { ...base, queueResult: incoming };
    case "agent_interpretation":
      return { ...base, agentInterpretation: incoming };
    case "reasoning_bundle":
      return { ...base, reasoningBundle: incoming };
    case "artifact_meta":
      return {
        ...base,
        ...(incoming.artifact_kind !== undefined ? { artifact_kind: incoming.artifact_kind } : {}),
        ...(incoming.preview_state !== undefined ? { preview_state: incoming.preview_state } : {}),
        ...(incoming.revision !== undefined ? { revision: incoming.revision } : {}),
        ...(incoming.parent_preview_id !== undefined ? { parent_preview_id: incoming.parent_preview_id } : {}),
        ...(incoming.agent_intent !== undefined ? { agent_intent: incoming.agent_intent } : {}),
        ...(incoming.editable_fields !== undefined ? { editable_fields: incoming.editable_fields } : {}),
        ...(incoming.ui_action !== undefined ? { ui_action: incoming.ui_action } : {}),
        ...(incoming.campaign_platform_id !== undefined ? { campaign_platform_id: incoming.campaign_platform_id } : {}),
        ...(incoming.campaign_code !== undefined ? { campaign_code: incoming.campaign_code } : {}),
      };
    case "list_preview":
      return {
        ...base,
        list_rows: incoming.rows,
        list_total_count: incoming.total_count,
        list_truncated: incoming.truncated,
        list_has_more: incoming.has_more,
        ...(incoming.filters_applied !== undefined
          ? { list_filters_applied: incoming.filters_applied }
          : {}),
      };
    default: {
      // TS exhaustiveness check: will error if a new kind is added to the union
      // without being handled above. At runtime, unknown kinds are ignored gracefully
      // so an outdated FE can keep rendering the bundle it understands.
      incoming satisfies never;
      return base;
    }
  }
}

/**
 * SSE event (not a preview artifact) emitted when agent pauses for a user decision
 * during preview compile. Consumed by the hook + PreviewClarificationModal; separate
 * channel from the artifact bundle above.
 */
export type ClarificationRequest = {
  request_id: string;
  question: string;
  options?: Array<{
    id: string;
    label: string;
    description?: string;
    default?: boolean;
    disabled?: boolean;
    disabled_reason?: string;
  }>;
  severity: "critical" | "soft";

  widget?: "choice" | "asset_picker" | "number_suggest" | "memory" | null;
  options_source?: "audiences" | "countries" | "platforms" | "apps" | null;
  multiple?: boolean;
  allow_custom?: boolean;

  suggest_value?: number | null;

  // PRD-09 §10 — Cross-session memory clarification gate.
  // Populated when widget === "memory": agent surfaces an ambiguous field
  // with a default carried from the PRD-11 ledger; operator must visibly
  // accept / override / skip (no silent default).
  app_id?: string;
  field_label?: string;
  field_key?: string;
  default_value?: string | null;
  default_source_ref?: string | null;

  context?: {
    field?: string;
    // BE convention: key is OMITTED when the corresponding upstream field
    // isn't confirmed yet. FE uses `in` checks to distinguish "not gated"
    // vs "gated by an empty value".
    filter_by?: { country_codes?: string[]; optimization_goal?: string };
  };

  // NEW — multi-question batch. When present + non-empty, FE renders each
  // sub-question in one card with a single Confirm. Top-level widget/options
  // fields above are ignored in batch mode (dispatcher routes on length > 0).
  questions?: ClarificationSubQuestion[];
};

export type ClarificationSubQuestion = {
  question_id: string;
  question: string;
  widget?: "choice" | "asset_picker" | "number_suggest";
  options?: Array<{
    id: string;
    label: string;
    description?: string;
    default?: boolean;
    disabled?: boolean;
    disabled_reason?: string;
  }>;
  options_source?: "audiences" | "countries" | "platforms" | "apps";
  multiple?: boolean;
  allow_custom?: boolean;
  suggest_value?: number;
  context?: {
    field?: string;
    filter_by?: { country_codes?: string[]; optimization_goal?: string };
  };
};

export type ClarificationResponseValue =
  | { kind: "choice"; choice_ids: string[]; custom?: string }
  | { kind: "asset_picker"; asset_codes: string[] }
  | { kind: "number_suggest"; amount: number }
  | { kind: "memory"; action: "accept" | "override"; final_value: string }
  | {
      kind: "batch";
      answers: Array<{ question_id: string; value: ClarificationResponseValue }>;
    };

/**
 * Emitted by `mcp__campaign__suggest_composer_redirect` when the agent
 * detects a CREATE-campaign brief is too vague to handle inline (≥3 of 4
 * fields game/market/budget/objective missing). FE intercepts the tool_result
 * and renders a CTA card that opens the in-pane ComposerForm with whatever
 * fields the agent did parse.
 *
 * Field naming follows BE-side payload as-is (snake_case). The
 * `creative_pack_ids` rename + `objective` drop both happen in
 * preview/composer-redirect-prefill.ts at the edge.
 */
export type ComposerRedirectPrefilled = {
  // Cross-workspace scope. BE backfills these in the redirect handler
  // (Sprint 6 W3 Approach C) by walking team_scope to find the workspace
  // owning `app_code`, then picking its first FB ad account. FE auto-binds
  // the composer's workspace + ad account picker so apps/pages/games/
  // countries filter correctly and saved audiences fetch hits the right
  // ad account.
  workspace_code?: string;
  ad_account_id?: string;
  // CREATE-only fields — agent-parsed brief snippets the form pre-fills.
  app_code?: string;
  country_codes?: string[];
  objective?: string;
  optimization_goal?: string;
  adset_daily_budgets?: number[];
  saved_audience_ids?: string[];
  asset_codes?: string[];
  campaign_daily_budgets?: number[];
  page_code?: string;
  game_id?: string;
  // EDIT-only — full snapshot from PHP via mcp__campaign__chat_first_get_campaign.
  current_state?: ComposerCurrentState;
};

export type ComposerRedirectMode = "CREATE" | "EDIT";

export type ComposerRedirectCampaignRef = {
  campaign_code: string;
  campaign_platform_id: string;
};

// Full campaign snapshot used to seed the EDIT composer form, per BE
// dispatch spec: nested `campaign` object plus child `adsets[]` and `ads[]`
// arrays. Budget values are in dollars (float) per the BE↔FE↔LLM Option 2
// contract — BE handles the dollars↔cents conversion at the single PHP queue
// boundary, so FE never converts in either direction.
export type ComposerCurrentState = {
  campaign: {
    name: string;
    status: CampaignManageStatus;
    daily_budget: number;
    objective?: string | null;
    // FE-derived from BE's snapshot: ABO when daily_budget=0 and budget
    // lives on adsets, CBO when campaign-level daily_budget is the
    // source-of-truth. Drives whether the campaign-level budget input is
    // editable in the EDIT form (ABO must edit per-adset).
    budget_mode?: "ABO" | "CBO";
  };
  adsets: Array<{
    id: string;
    name: string;
    status: CampaignManageStatus;
    daily_budget: number;
    optimization_goal: string;
    saved_audience_id?: string | null;
  }>;
  ads: Array<{
    id: string;
    adset_id: string;
    name: string;
    status: CampaignManageStatus;
    creative_ref?: { code: string; type?: string } | null;
    text_payload?: Record<string, unknown> | null;
  }>;
};

export type ComposerRedirect = {
  reason: string;
  intent_summary: string;
  // Default "CREATE" when missing (back-compat with V1 redirect payloads).
  mode?: ComposerRedirectMode;
  // Required when mode === "EDIT". BE guarantees presence; FE still treats
  // as optional at the type level so the parser can reject malformed events.
  campaign_ref?: ComposerRedirectCampaignRef;
  prefilled: ComposerRedirectPrefilled;
};
