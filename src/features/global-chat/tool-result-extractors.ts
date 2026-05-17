/**
 * Helpers that pull structured payloads out of `tool_result` SSE event
 * content. BE returns its preview / clarification / composer-redirect /
 * campaign-meta bundles inside the text content of tool results, often
 * wrapped in one of three envelope shapes that depend on the CLI version
 * forwarding the events. Centralising the extraction here lets the
 * stream-event-handler stay small and lets each extractor stay unit-
 * testable on its own (decompose-preview-bundle.test.ts and
 * extract-composer-redirect.test.ts already cover two of them).
 */

import type {
  CampaignManagePreviewEvent,
  ClarificationRequest,
  ComposerRedirect,
} from "./global-chat-contract";

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

type CanonicalScope = {
  workspace_code?: string;
  ad_account_id?: string;
};

function scopeFromObject(value: unknown): CanonicalScope | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  const workspaceCode = asNonEmptyString(obj.workspace_code);
  const adAccountId = asNonEmptyString(obj.ad_account_id);
  if (!workspaceCode && !adAccountId) return null;
  return {
    ...(workspaceCode ? { workspace_code: workspaceCode } : {}),
    ...(adAccountId ? { ad_account_id: adAccountId } : {}),
  };
}

/**
 * Yield every JSON-string candidate inside a tool_result `content` payload.
 *
 * V2 BE contract (agent_sdk_v2/agents/message_handler.py:24-30 +
 * routers/chat_stream.py:602-614) **specifies** `event.content` as the inner
 * JSON string (Claude Code CLI is expected to flatten the MCP
 * `[{type:"text",text}]` envelope before SDK emits). However, the local dev
 * CLI does NOT flatten — observed wire shape is the full Anthropic envelope
 * as a JSON-encoded string:
 *   `'{"content":[{"type":"text","text":"<inner JSON>"}]}'`
 * Confirmed 2026-05-14 via SSE capture for suggest_composer_redirect.
 *
 * The recursion handles all three shapes so FE keeps working regardless of
 * which CLI version emits:
 *   1. inner JSON string (BE-spec / flattened)            → single push
 *   2. envelope string with nested {content:[...]}        → recurse in
 *   3. list[dict] of `{type:"text",text}` blocks           → SDK multi-block
 */
export function unwrapToolResultTextBlocks(resultContent: unknown): string[] {
  const out: string[] = [];
  const visit = (v: unknown, depth: number) => {
    if (depth > 4) return;
    if (typeof v === "string") {
      out.push(v);
      try {
        const obj = JSON.parse(v);
        if (obj && typeof obj === "object" && !Array.isArray(obj) && Array.isArray((obj as { content?: unknown }).content)) {
          for (const inner of (obj as { content: unknown[] }).content) visit(inner, depth + 1);
        }
      } catch { /* not JSON, ignore */ }
      return;
    }
    if (Array.isArray(v)) {
      for (const item of v) visit(item, depth + 1);
      return;
    }
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.text === "string") visit(o.text, depth + 1);
      if (Array.isArray(o.content)) for (const item of o.content) visit(item, depth + 1);
    }
  };
  visit(resultContent, 0);
  return out;
}

/**
 * BE workaround: tools like `mcp__campaign__chat_first_edit_campaign`
 * return a full preview bundle in their tool_result text content but the
 * stream does NOT re-emit that as individual `type: preview` events. This
 * reader reconstructs the preview events a proper BE emitter would
 * produce, so the preview pane renders immediately without waiting for BE
 * to ship the event bridge.
 */
export function extractCampaignCodeFromContent(content: unknown): string | undefined {
  for (const text of unwrapToolResultTextBlocks(content)) {
    let obj: Record<string, unknown>;
    try { obj = JSON.parse(text); } catch { continue; }
    if (typeof obj.campaign_code === "string" && obj.campaign_code) return obj.campaign_code;
    const ref = obj.campaign_ref as Record<string, unknown> | undefined;
    if (typeof ref?.campaign_code === "string" && ref.campaign_code) return ref.campaign_code as string;
    const camp = obj.campaign as Record<string, unknown> | undefined;
    if (typeof camp?.campaign_code === "string" && camp.campaign_code) return camp.campaign_code as string;
  }
  return undefined;
}

export function extractCanonicalScopeFromToolResult(content: unknown): CanonicalScope | null {
  for (const text of unwrapToolResultTextBlocks(content)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }

    const executionPlan = parsed.execution_plan && typeof parsed.execution_plan === "object"
      ? (parsed.execution_plan as Record<string, unknown>)
      : undefined;
    const executionPlanData = executionPlan?.data && typeof executionPlan.data === "object"
      ? (executionPlan.data as Record<string, unknown>)
      : undefined;
    const audit = executionPlanData?.audit && typeof executionPlanData.audit === "object"
      ? (executionPlanData.audit as Record<string, unknown>)
      : executionPlan?.audit && typeof executionPlan.audit === "object"
        ? (executionPlan.audit as Record<string, unknown>)
        : undefined;

    const currentState = parsed.current_state && typeof parsed.current_state === "object"
      ? (parsed.current_state as Record<string, unknown>)
      : undefined;
    const campaign = parsed.campaign && typeof parsed.campaign === "object"
      ? (parsed.campaign as Record<string, unknown>)
      : undefined;
    const queueResult = parsed.queue_result && typeof parsed.queue_result === "object"
      ? (parsed.queue_result as Record<string, unknown>)
      : undefined;

    const candidates: unknown[] = [
      parsed.prefilled,
      parsed.owner_scope,
      parsed.source_ref,
      currentState?.owner_scope,
      currentState?.source_ref,
      campaign?.owner_scope,
      campaign?.source_ref,
      parsed.campaign_query,
      audit?.source_ref,
      queueResult,
      parsed,
    ];

    for (const candidate of candidates) {
      const scope = scopeFromObject(candidate);
      if (scope?.workspace_code && scope.ad_account_id) return scope;
    }
  }

  return null;
}

export function decomposePreviewBundle(resultContent: unknown): CampaignManagePreviewEvent[] {
  for (const text of unwrapToolResultTextBlocks(resultContent)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }
    const rawUiAction = parsed.ui_action ?? (parsed.data as Record<string, unknown> | undefined)?.ui_action;
    const uiAction =
      rawUiAction && typeof rawUiAction === "object"
        ? rawUiAction as Record<string, unknown>
        : undefined;
    const uiActionSource =
      uiAction?.source && typeof uiAction.source === "object"
        ? uiAction.source as Record<string, unknown>
        : undefined;
    const uiActionSourceAdsetId =
      typeof uiActionSource?.source_adset_id === "string"
        ? uiActionSource.source_adset_id
        : typeof uiActionSource?.adset_id === "string"
          ? uiActionSource.adset_id
          : "unknown";
    const previewId =
      typeof parsed.preview_id === "string"
        ? parsed.preview_id
        : uiAction?.type === "open_duplicate_adset_wizard"
          ? `ui_action:${uiAction.type}:${uiActionSourceAdsetId}`
          : null;
    if (!previewId) continue;

    const events: CampaignManagePreviewEvent[] = [];
    const rs = parsed.risk_summary as Record<string, unknown> | undefined;
    if (rs && typeof rs === "object") {
      events.push({ kind: "risk_summary", ...(rs as Omit<CampaignManagePreviewEvent & { kind: "risk_summary" }, "kind">) });
    }
    const cd = parsed.campaign_diff as { preview_id?: string; data?: unknown } | undefined;
    if (cd?.data) {
      events.push({ kind: "campaign_diff", preview_id: cd.preview_id ?? previewId, data: cd.data } as CampaignManagePreviewEvent);
    }
    const ep = parsed.execution_plan as { preview_id?: string; data?: unknown } | undefined;
    if (ep?.data) {
      events.push({ kind: "execution_plan", preview_id: ep.preview_id ?? previewId, data: ep.data } as CampaignManagePreviewEvent);
    }
    const qr = parsed.queue_result as Record<string, unknown> | undefined;
    if (qr && typeof qr === "object" && typeof qr.queue_group_id === "number") {
      const queueUrl = asNonEmptyString(qr.queue_url);
      const queueWorkspaceCode = asNonEmptyString(qr.workspace_code);
      const queueAdAccountId = asNonEmptyString(qr.ad_account_id);
      events.push({
        kind: "queue_result",
        preview_id: (qr.preview_id as string) ?? previewId,
        queue_group_id: qr.queue_group_id as number,
        ...(queueUrl ? { queue_url: queueUrl } : {}),
        ...(queueWorkspaceCode ? { workspace_code: queueWorkspaceCode } : {}),
        ...(queueAdAccountId ? { ad_account_id: queueAdAccountId } : {}),
        stats: (qr.stats as Record<string, unknown>) ?? {},
        approval_state: (qr.approval_state as string) ?? "auto",
        data: qr.data as Record<string, unknown> | undefined,
      });
    }
    // List preview (chat_first_list_campaigns) — synthesize one list_preview
    // event carrying the row payload. artifact_meta path below also fires for
    // the kind/intent fields. Detection is fault-tolerant: trust artifact_kind
    // when present, else fall back to the rows + total_count shape.
    const looksLikeList =
      parsed.artifact_kind === "list_preview" ||
      (Array.isArray(parsed.rows) && typeof parsed.total_count === "number");
    if (looksLikeList) {
      const rows = Array.isArray(parsed.rows) ? parsed.rows : [];
      const total = typeof parsed.total_count === "number" ? parsed.total_count : rows.length;
      const filtersRaw =
        parsed.list_filters_applied !== undefined
          ? parsed.list_filters_applied
          : parsed.filters_applied;
      const filters = filtersRaw as { offset?: unknown } | undefined;
      const offsetVal = typeof filters?.offset === "number" ? filters.offset : 0;
      const hasMore = typeof parsed.has_more === "boolean"
        ? parsed.has_more
        : offsetVal + rows.length < total;
      events.push({
        kind: "list_preview",
        preview_id: previewId,
        rows,
        total_count: total,
        truncated: parsed.truncated === true,
        has_more: hasMore,
        ...(filtersRaw !== undefined
          ? { filters_applied: filtersRaw as Record<string, unknown> }
          : {}),
      } as CampaignManagePreviewEvent);
    }
    // PRD-03 v2.4 metadata — gates the receipt-style preview pane.
    const campaignRef = parsed.campaign_ref as Record<string, unknown> | undefined;
    const campaignPlatformId =
      typeof parsed.campaign_platform_id === "string" && parsed.campaign_platform_id
        ? parsed.campaign_platform_id
        : typeof campaignRef?.campaign_platform_id === "string"
          ? campaignRef.campaign_platform_id as string
          : undefined;
    const campaignCode =
      typeof parsed.campaign_code === "string" && parsed.campaign_code
        ? parsed.campaign_code
        : typeof campaignRef?.campaign_code === "string"
          ? campaignRef.campaign_code as string
          : undefined;
    const hasV2Meta =
      parsed.editable_fields !== undefined ||
      parsed.agent_intent !== undefined ||
      parsed.artifact_kind !== undefined ||
      parsed.preview_state !== undefined ||
      parsed.revision !== undefined ||
      parsed.parent_preview_id !== undefined ||
      uiAction !== undefined ||
      campaignPlatformId !== undefined ||
      campaignCode !== undefined;
    if (hasV2Meta) {
      type MetaEvent = Extract<CampaignManagePreviewEvent, { kind: "artifact_meta" }>;
      const meta: MetaEvent = {
        kind: "artifact_meta",
        preview_id: previewId,
        ...(parsed.artifact_kind !== undefined ? { artifact_kind: parsed.artifact_kind as MetaEvent["artifact_kind"] } : {}),
        ...(parsed.preview_state !== undefined ? { preview_state: parsed.preview_state as MetaEvent["preview_state"] } : {}),
        ...(typeof parsed.revision === "number" ? { revision: parsed.revision } : {}),
        ...(parsed.parent_preview_id !== undefined ? { parent_preview_id: parsed.parent_preview_id as string | null } : {}),
        ...(parsed.agent_intent !== undefined ? { agent_intent: parsed.agent_intent as MetaEvent["agent_intent"] } : {}),
        ...(parsed.editable_fields !== undefined ? { editable_fields: parsed.editable_fields as MetaEvent["editable_fields"] } : {}),
        ...(uiAction !== undefined ? { ui_action: uiAction as MetaEvent["ui_action"] } : {}),
        ...(campaignPlatformId !== undefined ? { campaign_platform_id: campaignPlatformId } : {}),
        ...(campaignCode !== undefined ? { campaign_code: campaignCode } : {}),
      };
      events.push(meta);
    }
    if (events.length > 0) return events;
  }
  return [];
}

/**
 * BE's `mcp__campaign__raise_clarification` tool returns the clarification
 * request shape INSIDE tool_result text content rather than as a top-level
 * `clarification_request` SSE event. Extract the embedded payload so the
 * dispatcher can render a widget. Tolerant of the event arriving via either
 * channel — this helper only fires when the tool-call path is used.
 *
 * Inner shape (flat, BE-emitted): `{ type: "clarification_request", request_id, question, widget, options?, ... }`
 * Outer shape we return to setClarificationRequest: the same fields minus `type`.
 */
export function extractClarificationFromToolResult(resultContent: unknown): ClarificationRequest | null {
  for (const text of unwrapToolResultTextBlocks(resultContent)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }
    if (parsed.type !== "clarification_request") continue;
    if (typeof parsed.request_id !== "string" || typeof parsed.question !== "string") continue;
    const { type: _t, ...rest } = parsed;
    return rest as unknown as ClarificationRequest;
  }
  return null;
}

/**
 * BE's `mcp__campaign__suggest_composer_redirect` tool returns a CTA payload
 * inside tool_result text content. Same envelope pattern as
 * extractClarificationFromToolResult — JSON-parse the text block, validate
 * `type === "composer_redirect"`, return the inner `data` field.
 */
export function extractComposerRedirectFromToolResult(resultContent: unknown): ComposerRedirect | null {
  for (const text of unwrapToolResultTextBlocks(resultContent)) {
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(text); } catch { continue; }
    if (parsed.type !== "composer_redirect") continue;
    const data = parsed.data as Record<string, unknown> | undefined;
    if (!data || typeof data.reason !== "string" || typeof data.intent_summary !== "string") continue;
    const prefilledRaw =
      data.prefilled && typeof data.prefilled === "object"
        ? (data.prefilled as Record<string, unknown>)
        : {};
    // BE Sprint 6 W2 emits redirects with inconsistent mode/campaign_ref
    // shapes — sometimes the `mode` field is missing, sometimes it's set to
    // "CREATE" even when the agent attached a full campaign snapshot. Trust
    // the structural signal.
    const cs =
      prefilledRaw.current_state && typeof prefilledRaw.current_state === "object"
        ? (prefilledRaw.current_state as Record<string, unknown>)
        : null;
    const csCampaign =
      cs && typeof cs.campaign === "object" && cs.campaign !== null
        ? (cs.campaign as Record<string, unknown>)
        : null;
    const ownerScope =
      data.owner_scope && typeof data.owner_scope === "object"
        ? (data.owner_scope as Record<string, unknown>)
        : cs?.owner_scope && typeof cs.owner_scope === "object"
          ? (cs.owner_scope as Record<string, unknown>)
          : null;
    // Canonical tenant scope from BE: prefer redirect.prefilled.* first,
    // then owner_scope fallback when redirect payload is partially missing.
    const prefilled: ComposerRedirect["prefilled"] = {
      ...(prefilledRaw as ComposerRedirect["prefilled"]),
      ...(asNonEmptyString(prefilledRaw.workspace_code)
        ? { workspace_code: asNonEmptyString(prefilledRaw.workspace_code) }
        : asNonEmptyString(ownerScope?.workspace_code)
          ? { workspace_code: asNonEmptyString(ownerScope?.workspace_code) }
          : {}),
      ...(asNonEmptyString(prefilledRaw.ad_account_id)
        ? { ad_account_id: asNonEmptyString(prefilledRaw.ad_account_id) }
        : asNonEmptyString(ownerScope?.ad_account_id)
          ? { ad_account_id: asNonEmptyString(ownerScope?.ad_account_id) }
          : {}),
    };
    const hasCampaignSnapshot =
      !!csCampaign ||
      (!!cs &&
        (typeof cs.campaign_name === "string" ||
          typeof cs.campaign_id === "string" ||
          typeof cs.campaign_platform_id === "string"));
    const explicitMode = data.mode === "EDIT" || data.mode === "CREATE" ? data.mode : null;
    const mode: "CREATE" | "EDIT" = hasCampaignSnapshot ? "EDIT" : explicitMode ?? "CREATE";

    if (mode === "EDIT") {
      const topRef = data.campaign_ref as { campaign_code?: unknown; campaign_platform_id?: unknown } | undefined;
      const csCode = csCampaign?.campaign_code ?? cs?.campaign_code;
      const csPlatformId = csCampaign?.campaign_platform_id ?? cs?.campaign_platform_id ?? csCampaign?.campaign_id ?? cs?.campaign_id;
      const code = typeof topRef?.campaign_code === "string" && topRef.campaign_code
        ? topRef.campaign_code
        : typeof csCode === "string" ? csCode : "";
      const platformId = typeof topRef?.campaign_platform_id === "string" && topRef.campaign_platform_id
        ? topRef.campaign_platform_id
        : typeof csPlatformId === "string" ? csPlatformId : "";
      if (!platformId) continue;
      if (!prefilled.current_state) continue;
      return {
        reason: data.reason,
        intent_summary: data.intent_summary,
        mode,
        campaign_ref: { campaign_code: code, campaign_platform_id: platformId },
        prefilled,
      };
    }
    return {
      reason: data.reason,
      intent_summary: data.intent_summary,
      mode,
      prefilled,
    };
  }
  return null;
}
