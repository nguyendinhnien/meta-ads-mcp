# Design: V2 Agent Campaign Upgrade — FE Scope

**Date:** 2026-04-17
**Status:** Draft (awaiting user review)
**Repo:** `p25002_the_creator` (FE)
**Related PRDs:**
- `zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-01-architecture-global-chat-campaign-manage.md`
- `zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-02-v2-migration-plan.md`
- `zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-03-preview-pane-ux.md`
- `zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-04-error-shape-contract.md`

---

## Overview

Upgrade FE-side integration giữa `global-chat` và `campaign-manage` để khớp với V2 agent runtime (PRD-01 — V2 queue endpoint, `agent_context` canonical contract, per-action preview pane UX). Scope bao phủ 4 workstream FE độc lập:

- **A. Error messages map (V2 taxonomy)** — hardcode `V2_ERROR_MESSAGES` và wire vào error render path (PRD-04 Decision A1 locked).
- **B. Shared preview primitives** — risk heatmap, audit footer, confirm button state machine, reasoning badge, clarification modal, creative preview, derivers (PRD-03 §3 shared elements).
- **C. Edit + Duplicate variants** — 2 per-action preview pane layouts (PRD-03 §2.2 + §2.3, Phase 1).
- **D. Create variant** — Agent Interpretation + Creative preview + asset-status zone (PRD-03 §2.1, Phase 2).

Ship tất cả 4 workstream cùng release với BE V2 migration (PRD-02 §5 timeline 5 ngày).

---

## Locked design decisions (from brainstorm 2026-04-17)

1. **Component strategy = 3 separate variant components + shared primitives** (PRD-03 §5.2 CTO concern resolved: ~60% shared primitives, distinct primary zones).
2. **Data source = hybrid BE/FE** (PRD-03 §5.3):
   - BE emit 2 artifact types mới: `agent_interpretation`, `reasoning_bundle`.
   - FE derive từ existing artifacts: Source→Target Mapping (từ `campaign_diff` copy op), Creative Preview (từ `execution_plan.audit` + workspace_context assets).
3. **"Needs decision" flow = blocking** (PRD-03 §5.5). Agent pause + gửi SSE `clarification_request` event. FE render blocking modal, user pick xong mới resume artifact stream.
4. **Creative Preview in Edit variant = conditional** (PRD-03 §5.4). Render khi `changed_fields ∩ {creative_ref, text_payload} ≠ ∅` OR `blocked_reasons ⊇ {creative_change}`.
5. **Confirm button flow = chat message + local preview_id** (PRD-03 §3.3). FE gửi text message "Xác nhận publish preview" kèm `last_preview_id` field side-channel. BE router parse text + preview_id, dispatch `create_campaign_manage_queue(preview_id)`.

---

## File structure & component tree

```
src/
├── lib/agent/
│   └── error-messages.ts              [NEW]   Workstream A
│
└── features/global-chat/
    ├── ChatPreview.tsx                [REFACTOR]  variant dispatcher
    ├── global-chat-contract.ts        [EXTEND]    +2 artifact types, +clarification, +merged bundle
    ├── use-global-chat-messages.ts    [EXTEND]    activePreviewId, clarification, sendConfirmMessage, error resolver wiring
    ├── GlobalChatContext.tsx          [EXTEND]    activePreviewId + clarificationRequest + previewArtifacts dict
    │
    └── preview/                       [NEW]   Workstream B + C + D
        ├── shared/
        │   ├── PreviewRiskHeatmap.tsx
        │   ├── PreviewAuditFooter.tsx
        │   ├── PreviewConfirmButton.tsx
        │   ├── PreviewReasoning.tsx
        │   ├── PreviewClarificationModal.tsx
        │   ├── PreviewCreativePreview.tsx
        │   └── preview-derivers.ts
        │
        ├── ChatPreviewEdit.tsx
        ├── ChatPreviewDuplicate.tsx
        └── ChatPreviewCreate.tsx
```

**Delta:** 2 NEW top-level (`error-messages.ts` + `preview/` dir), 4 EXTEND in `global-chat/`, 10 NEW inside `preview/` (3 variants + 7 shared).

**Rationale:** shared primitives placed close to call site (`features/global-chat/preview/shared/`), not under `components/custom/`, vì chúng không generic — tied tightly to preview pane concern.

---

## Contract extensions

### 1. `global-chat-contract.ts` additions

Thêm 2 artifact types mới (BE scope):

```ts
// Artifact: agent_interpretation (Create variant primary zone)
export type AgentInterpretationArtifact = {
  preview_id: string;
  kind: "agent_interpretation";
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

// Artifact: reasoning_bundle (all 3 variants)
export type ReasoningBundleArtifact = {
  preview_id: string;
  kind: "reasoning_bundle";
  data: {
    entries: Array<{
      ref: { kind: "campaign" | "adset" | "ad" | "field"; id: string; field?: string };
      text: string;
      source_turn_index?: number;
    }>;
  };
};
```

Union type `CampaignManagePreviewEvent` mở rộng thành 6 kinds:
`risk_summary | campaign_diff | execution_plan | queue_result | agent_interpretation | reasoning_bundle`.

Merged bundle (FE side, keyed theo `preview_id`):

```ts
export type MergedPreviewBundle = {
  previewId: string;
  riskSummary?: RiskSummary;
  campaignDiff?: CampaignDiff;
  executionPlan?: ExecutionPlan;
  agentInterpretation?: AgentInterpretationArtifact;
  reasoningBundle?: ReasoningBundleArtifact;
  queueResult?: QueueResult;
};
```

### 2. Clarification SSE event (BE scope + FE parse)

```ts
export type ClarificationRequest = {
  request_id: string;
  question: string;          // user-facing text
  options: Array<{
    id: string;              // wire value user chooses
    label: string;           // user-facing text
    default?: boolean;
  }>;
  severity: "critical" | "soft";  // Q3 chosen "blocking always" — severity chỉ để styling, không gate UI
};
```

SSE event shape: `{ type: "clarification_request", request: ClarificationRequest }`.

### 3. `ChatRequest` addition (side-channel cho Confirm button)

```ts
export type ChatRequest = {
  message: string;
  messages?: Array<{ role: "user" | "assistant"; content: string }>;
  session_id?: string;
  workspace_code?: string;
  ad_account_id?: string;
  workspace_context?: WorkspaceContext;
  agent_context?: AgentContextEnvelope | null;
  last_preview_id?: string;  // ← NEW: side-channel cho button click
};
```

BE router: nếu `last_preview_id` có mặt + `message` match pattern "Xác nhận publish preview" / "Confirm publish" → dispatch trực tiếp `create_campaign_manage_queue(preview_id=last_preview_id)`. Nếu không → flow bình thường qua LLM.

---

## State management

### `GlobalChatContext` extends

- `agentContext: GlobalChatAgentContext | null` (đã có)
- `activePreviewId: string | null` — update mỗi khi artifact arrive, clear khi session change / TTL expire
- `previewArtifacts: Record<string, MergedPreviewBundle>` — keyed theo preview_id; store đủ 6 artifact kinds
- `clarificationRequest: ClarificationRequest | null` — modal trigger; clear khi user trả lời

Session change (`useEffect([sessionId])`) clear cả 3.

### `useGlobalChatMessages` extends

- `sendMessage(text)` (đã có)
- `sendConfirmMessage(previewId: string)` — button click handler, gửi `{ message: "Xác nhận publish preview", ..., last_preview_id: previewId }`
- `sendClarificationResponse(requestId: string, choiceId: string)` — modal submit handler, gửi message `{ message: "<choice label>", ..., clarification_response: { request_id, choice: choiceId } }`
- SSE parse handlers mới: `preview.kind ∈ {agent_interpretation, reasoning_bundle}` → merge vào `previewArtifacts[preview_id]`
- SSE parse handler mới: `type: "clarification_request"` → set `clarificationRequest`, KHÔNG push vào messages

### Error handling extend

Case `error` trong SSE parse (hiện tại dòng 208-209 của `use-global-chat-messages.ts`):

```ts
case "error": {
  const code = event.code as string | undefined;
  const rawMessage = event.message as string | undefined;
  const resolved = code
    ? resolveErrorMessage(code, rawMessage)
    : { message: rawMessage ?? "An error occurred.", retryable: false };
  return [...rest, {
    ...last,
    content: resolved.message,
    errorMeta: { code, hint: resolved.hint, retryable: resolved.retryable, rawMessage },
    isStreaming: false,
  }];
}
```

`ChatMessage` type extend với `errorMeta?: { code?; hint?; retryable; rawMessage? }`.

---

## Component specs

### Shared primitives (`preview/shared/`)

#### `PreviewRiskHeatmap`

**Props:** `{ riskSummary: RiskSummary | null; executionPlan: ExecutionPlan | null }`

**Render:** 3 cột thống kê (campaigns/adsets/ads) + list `blocked_reasons` với màu theo severity:
- `objective_change`, `validation_failed`, `structural_change`, `audience_change`, `cross_account_copy`, `tenant_mismatch`, `asset_not_ready` → 🔴
- `threshold_exceeded`, `creative_change` → 🟡
- Empty list → 🟢 badge "Validation pass"
- Khi `riskSummary` null → ⚪ placeholder "Risk assessment pending"

Resolve message dùng `resolveErrorMessage(reason)` thay raw enum.

#### `PreviewAuditFooter`

**Props:** `{ previewId: string; ttlSeconds: number; fingerprint?: string; sourceTurnIndex?: number; onRebuild?: () => void }`

**Render:**
```
─────────────────────────────────────────────────────────────
Preview ID: prv_abc123  |  Created: 10:34  |  TTL: 4m 12s
Fingerprint: sha256:a1b2c3...  |  Source turn: msg #7
[View full payload JSON]  [Copy trace ID]
─────────────────────────────────────────────────────────────
```

- TTL countdown update mỗi giây qua `useEffect` + `setInterval`.
- TTL = 0 → render red "Preview expired" + button `onRebuild`.
- TTL fallback: nếu `execution_plan.data.preview_ttl_seconds` không có → hardcode 1800 (30 min, PRD-01 §8.1).

#### `PreviewConfirmButton`

**Props:** `{ state: "validating" | "ready" | "confirming" | "published" | "failed" | "blocked" | "expired"; queueGroupId?: number; errorMessage?: string; onConfirm: () => void; onRetry?: () => void }`

**State machine:** PRD-03 §3.3:
- `validating` → disabled, spinner, "Validating…"
- `ready` → enabled green "Confirm & Publish"
- `confirming` → disabled, spinner, "Confirming…"
- `published` → success green với queue_group_id + link
- `failed` → enabled red với message + Retry button
- `blocked` → disabled red "Resolve blocks to publish"
- `expired` → disabled gray "Preview expired"

Derived trong variant: `state = blocked_reasons.some(isRed) ? "blocked" : (ttl === 0 ? "expired" : ...)`.

#### `PreviewReasoning`

**Props:** `{ entries?: ReasoningBundleArtifact["data"]["entries"]; ref: { kind; id; field? } }`

Render 1 inline badge (vd "Why? agent: 'ROAS tăng 7-day, tăng budget fit target…'") + click-to-expand full text + link "→ msg #7" scroll chat lên source turn.

Fallback: nếu `entries` null/empty → render nothing (không blank badge).

#### `PreviewClarificationModal`

**Props:** `{ request: ClarificationRequest | null; onSubmit: (requestId: string, choiceId: string) => void }`

Blocking modal (không đóng được bằng ESC, không overlay click). Render `question` + list options dạng radio + submit button.

Default selection theo `option.default=true`. Nếu không có default → submit disabled cho đến khi pick.

#### `PreviewCreativePreview`

**Props:** `{ assetRefs: Array<{ assetCode: string; status?: string }>; workspaceAssets: WorkspaceContext["assets"]; blockedReasons?: string[] }`

Render thumbnail grid (từ `workspaceAssets` lookup), status badge (`done` → 🟢, `processing` → 🟡, `failed` → 🔴). Policy check row dựa theo `blocked_reasons` có `creative_change`.

#### `preview-derivers.ts`

Pure functions:

```ts
export function deriveSourceTargetMapping(
  diff: CampaignDiff["data"] | undefined,
  page: CampaignManagePageContext,
): SourceTargetMapping | null;

export function deriveCreativeRefs(
  diff: CampaignDiff["data"] | undefined,
  executionPlan: ExecutionPlan["data"] | undefined,
): Array<{ assetCode: string }>;

export function deriveConfirmState(
  bundle: MergedPreviewBundle | null,
  ttlSeconds: number,
  isConfirming: boolean,
  isPublished: boolean,
  errorCode?: string,
): PreviewConfirmButtonState;
```

---

### Variant components

#### `ChatPreviewEdit`

**Zones (in order):**
1. "🎯 WHAT CHANGED" — render diff từ `campaignDiff.data.campaign_patch` + `adset_patches` + `ad_patches`. Mỗi field line có inline `PreviewReasoning` ref=field.
2. "🎨 CREATIVE PREVIEW" — conditional: only render khi `changed_fields ∩ {creative_ref, text_payload} ≠ ∅`. `PreviewCreativePreview` với assets lookup từ workspace_context.
3. "⚠️ RISK ASSESSMENT" — `PreviewRiskHeatmap`.
4. "📋 FULL CAMPAIGN STRUCTURE" — collapsed JSON tree (reuse existing Legacy render style).
5. `PreviewAuditFooter` + `PreviewConfirmButton` ở bottom.

#### `ChatPreviewDuplicate`

**Zones:**
1. "🔄 SOURCE → TARGET MAPPING" — `deriveSourceTargetMapping(campaignDiff.data, page)` output. 3 sub-sections: PRESERVED list, ADAPTED list, NEEDS DECISION inline (nếu có clarification đã resolve, show kết quả; nếu blocking thì modal đã handle).
2. "🎨 CREATIVE PREVIEW" — unconditional (duplicate thường clone creative).
3. "⚠️ RISK ASSESSMENT" — `PreviewRiskHeatmap` với cross-account risk callout.
4. "📋 FULL CAMPAIGN STRUCTURE" — collapsed, toggle "Show source for comparison".
5. `PreviewAuditFooter` + `PreviewConfirmButton`.

#### `ChatPreviewCreate`

**Zones:**
1. "📝 AGENT INTERPRETATION" — render `agentInterpretation.data.summary` + parsed_fields grid + missing_info section. Fallback nếu artifact chưa có: render warning banner + last assistant message.
2. "🎨 CREATIVE PREVIEW" — unconditional, derive từ execution_plan + workspace assets.
3. "⚠️ RISK ASSESSMENT" — `PreviewRiskHeatmap` với account-warmup + first-creative risk.
4. "📋 FULL CAMPAIGN STRUCTURE" — collapsed.
5. `PreviewAuditFooter` + `PreviewConfirmButton`.

#### `ChatPreview` (dispatcher)

**Logic:**
```ts
const action = agentContext?.pageContext?.action ?? "create";
const bundle = activePreviewId ? previewArtifacts[activePreviewId] : null;

switch (action) {
  case "edit":   return <ChatPreviewEdit bundle={bundle} ... />;
  case "copy":   return <ChatPreviewDuplicate bundle={bundle} ... />;
  default:       return <ChatPreviewCreate bundle={bundle} ... />;
}
```

Thêm `PreviewClarificationModal` render ở layer trên cùng (bên ngoài variant), hook vào `clarificationRequest` + `sendClarificationResponse`.

---

## Error messages (`src/lib/agent/error-messages.ts`)

**Scope:** full PRD-01 §11 taxonomy (~23 codes) + 5 V2 codes từ PRD-04 §5 Decision A1.

**Shape:**
```ts
export const V2_ERROR_MESSAGES: Record<string, { message: string; hint?: string; retryable: boolean }> = {
  // PRD-04 V2-specific
  INVALID_CAMPAIGN_NAME_FORMAT: { ... },
  CAMPAIGN_ACTION_INVALID: { ... },
  ADSET_ACTION_INVALID: { ... },
  AD_ACTION_INVALID: { ... },
  ASSET_NOT_READY: { ... },

  // PRD-01 §11 taxonomy
  single_operation_required: { ... },
  tenant_mismatch: { ... },
  contract_version_mismatch: { ... },
  invalid_page_context: { ... },
  invalid_draft_context: { ... },
  source_refetch_failed: { ... },
  unsafe_drift: { ... },
  objective_change: { ... },
  validation_failed: { ... },
  structural_change: { ... },
  audience_change: { ... },
  creative_change: { ... },
  cross_account_copy: { ... },
  threshold_exceeded: { ... },
  preview_cache_unavailable: { ... },
  preview_already_publishing: { ... },
  preview_expired: { ... },
  log_failed: { ... },
  queue_failed: { ... },
  zps_action_invalid: { ... },
  campaign_name_format_invalid: { ... },
  asset_not_ready: { ... },
  workspace_permission_denied: { ... },
};

export function resolveErrorMessage(
  code: string,
  fallback?: string,
): { message: string; hint?: string; retryable: boolean } {
  return V2_ERROR_MESSAGES[code] ?? { message: fallback ?? code, retryable: false };
}
```

Message Vietnamese, hint Vietnamese, retryable boolean. Call site:
- `useGlobalChatMessages` error SSE case → `ChatMessage.errorMeta` + chat bubble.
- `PreviewRiskHeatmap` → render blocked_reasons.
- `PreviewConfirmButton` failed state → `errorMessage` prop.

---

## Testing strategy

### Unit (Jest + RTL)

- **Derivers** (`preview-derivers.test.ts`): 15 cases covering edit/copy ops, empty diffs, cross-account, skip blueprints, missing fields.
- **Error resolver** (`error-messages.test.ts`): all 23 codes, unknown code fallback, missing fallback.
- **Shared components** (`PreviewRiskHeatmap.test.tsx`, etc.): render states per prop combination.

### Integration (Jest + MSW)

- **Hook SSE parsing** (`use-global-chat-messages.integration.test.ts`): mock `fetch` returning SSE stream với 6 artifact kinds + `clarification_request` + `error` — verify state updates.
- **Dispatch** (`ChatPreview.integration.test.tsx`): render với agentContext variations → verify variant mount.

### E2E (Cypress)

- Happy Edit: click campaign-manage edit → send prompt → verify 3 zones render → click confirm → verify queue_result.
- Happy Duplicate + clarification: trigger clarification → verify modal blocking → pick option → verify resume + render.
- Error path: `INVALID_CAMPAIGN_NAME_FORMAT` → verify Vietnamese message + Retry.
- TTL expire: time-shift → verify audit footer expired state → confirm disabled.

### Manual smoke

- 3 variants render đúng khi mở campaign-manage 3 action khác nhau.
- Session switch không leak preview_id.
- Double-click Confirm không double-submit.

---

## Edge cases & risks

| Edge case | Risk | Mitigation |
|---|---|---|
| Session switch mid-preview | preview_id leak | `useEffect([sessionId])` clear `activePreviewId + previewArtifacts + clarificationRequest` |
| Double-click Confirm | Double-submit | Disable button khi state=`confirming`; BE Redis lock = backstop |
| Multiple previews trong 1 session | activePreviewId overwrite | `previewArtifacts` dict giữ đủ; audit footer highlight "Không phải preview mới nhất" |
| BE chưa emit `reasoning_bundle` | Inline reasoning empty | `PreviewReasoning` null → render nothing |
| BE chưa emit `agent_interpretation` | Create variant zone rỗng | Fallback: render warning banner + last assistant message text |
| Modal ESC close | Stale clarification | Modal force-block ESC + overlay click; cancel button explicit |
| `preview_ttl_seconds` không có | Countdown broken | Hardcode 1800 (30m per PRD-01 §8.1) |
| TTL expire giữa khi user đọc | Confirm disabled | "Rebuild" button trong footer re-send last message |

---

## Minimum-viable scope nếu BE slip

Nếu PRD-02 PR 2 slip (Create flow BE):
- Ship Workstream A + B + C đầy đủ (Edit + Duplicate + shared + error messages).
- Workstream D (Create variant) scope-down: render basic diff artifact, skip Agent Interpretation, Phase 2 ship khi BE ready.

Nếu PRD-02 PR 1 slip (Manage flow BE):
- Block toàn bộ FE ship — không có preview nào work.

FE độc lập:
- Workstream A (`error-messages.ts`) có thể ship anytime, zero BE dependency.
- Shared primitives + derivers có thể build + test unit trước BE ready.

---

## Acceptance criteria

1. **AC-FE-01** — 3 variants render khác nhau khi `agent_context.page.action ∈ {edit, copy, null}`.
2. **AC-FE-02** — V2_ERROR_MESSAGES resolve đúng 23 codes + fallback cho unknown.
3. **AC-FE-03** — Confirm button state machine đi qua đủ `ready → confirming → published`.
4. **AC-FE-04** — Clarification modal blocking, chỉ resume sau khi user submit choice.
5. **AC-FE-05** — Preview TTL expire → disable confirm + show rebuild CTA.
6. **AC-FE-06** — Session switch clear preview state (activePreviewId, previewArtifacts, clarificationRequest).
7. **AC-FE-07** — Creative Preview conditional render ở Edit chỉ khi `changed_fields ∩ {creative_ref, text_payload} ≠ ∅`.
8. **AC-FE-08** — Derivers là pure functions, deterministic output theo input (snapshot test).

---

## Open items / follow-up

- BE coordination: confirm `agent_interpretation` + `reasoning_bundle` artifact schemas shipped cùng V2 migration (PR 2).
- BE coordination: confirm SSE `clarification_request` event schema.
- BE coordination: confirm `execution_plan.data.preview_ttl_seconds` field expose.
- BE coordination: confirm router parse `message + last_preview_id` để dispatch `create_campaign_manage_queue` — nếu không feasible, cân nhắc fallback option B (intent field).
- Post-ship iteration: instrument preview rejection reason (PRD-03 §4 Data concern).
- Post-ship iteration: decide variant skew — nếu edit chiếm >80% traffic, cân nhắc consolidate Duplicate + Create sau.

---

## Ship ordering

Phase 1 (parallel dev, 3-4 ngày):
1. Workstream A (`error-messages.ts`) — 0.5 ngày, zero dep.
2. Workstream B (shared primitives + derivers) — 1.5 ngày, zero BE dep.
3. Workstream C (Edit + Duplicate variants) — 2 ngày, cần BE artifact types ready cuối Phase 1.

Phase 2 (+2 ngày sau Phase 1):
4. Workstream D (Create variant) — 2 ngày, cần BE PR 2 ready.

Total: 4-6 ngày FE. Khớp với PRD-02 §5 5-day timeline nếu Phase 2 overlap với BE QA window.
