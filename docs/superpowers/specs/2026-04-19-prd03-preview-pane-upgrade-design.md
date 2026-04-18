# PRD-03 v2.4 Preview Pane Upgrade — FE Design Spec

**Date:** 2026-04-19
**Scope:** FE implementation of PRD-03 v2.4 paradigm (workspace with guardrails) + composer form path (BE Option b). Full rewrite of existing v1 readonly-gate preview variants.
**Source PRD:** `/Users/lap60705/zps_ws/projects/zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-03-preview-pane-ux.md`
**Status:** Draft — pending user review
**Owner:** FE (niennd)
**BE coordination:** confirmed Option B (new `validate_preview_patch` endpoint) + structural change endpoint + BL-009 / BL-011 / PREVIEW_SUPERSEDED — shipping alongside FE A3 sprint.

---

## 1. Summary

PRD-03 v2.3 → v2.4 is a paradigm shift: preview pane stops being a readonly confirmation gate and becomes a **workspace with guardrails**. User can inline-edit a whitelist of fields; blacklist fields trigger a structural-change flow that produces a new artifact with a `parent_preview_id` chain. Three variants (CREATE / EDIT / DUPLICATE) share ~60% of primitives. CREATE has two entry paths: agent-brief-parse (chat) and composer form (direct FE → BE preview endpoint, bypasses agent parse).

### Locked decisions (brainstorming)

| # | Question | Decision |
|---|---|---|
| Scope | Phase of PRD-03 in this effort | **C** — full PRD-03 v2.4 (A2 + A3 sprints) |
| — | BE create-path direction | **Option b** — composer form bypass agent brief-parse |
| Q2 | Composer form placement | **A** — inside preview pane (replaces empty state) |
| Q3 | Composer entry point | **A** — Welcome quick action "Create campaign" swaps to composer |
| Q4 | Composer field set v1 | **A** — simple (1 campaign, 1 adset implicit, ~8 essentials) |
| Q5 | Intent-gate for composer path | **A** — skip (composer = explicit intent) |
| Q6 | Validate endpoint shape | **B** — new `POST /api/v1/preview/{id}/validate` with `{field_patches, revision}` |
| Q7 | Structural change scope | **A** — included in A3 alongside validate endpoint |
| Arch | Refactor organization | **1** — big bang rewrite on existing variant files |

### Sprint split

- **A2 (this sprint, FE ~3-4 days):** artifact shape v2 + state machine render + composer + rewrite variants + primitives. Stubs validate call until BE A3 lands. Ship behind `NEXT_PUBLIC_PREVIEW_V2_ENABLED` flag (off prod, on dev).
- **A3 (next sprint, FE ~2-3 days after BE endpoints in qc):** validate round-trip live + structural change + attribution events + revision-aware submit. Flip flag on prod once QC smoke passes.

---

## 2. Artifact v2 contract & routing

### 2.1 Types (extend `global-chat-contract.ts`)

```ts
export type PreviewState = "proposed" | "editing" | "validated" | "locked";
export type ArtifactKind = "create_preview" | "edit_preview" | "duplicate_preview";
export type FieldPath = string; // e.g. "campaigns[0].adsets[1].daily_budget"

export type AgentIntentSource =
  | "agent_brief_parse"   // CREATE via chat
  | "composer_form"       // CREATE via composer
  | "source_campaign"     // EDIT
  | "duplicate_source"    // DUPLICATE
  | "structural_change";  // re-preview after blacklist change

export type AgentIntent = {
  summary: string;
  assumptions: string[];
  source: AgentIntentSource;
  last_updated_at?: string;
  ambiguities?: Array<{ field: string; question: string; options?: string[] }>;
};

export type FieldWidgetType = "text" | "number" | "toggle" | "locked_display";

export type EditableFieldSpec = {
  edit_widget: FieldWidgetType;
  lock_reason?: "structural_field" | "preserve_pattern" | "legacy_readonly";
  current_value: unknown;
  agent_suggested_value: unknown;
  number_min?: number;
  number_max?: number;
  number_step?: number;
  text_max_length?: number;
  toggle_labels?: { on: string; off: string };
  locked_display_current?: string;
};

export type CampaignManageArtifactV2 = {
  preview_id: string;
  artifact_kind: ArtifactKind;
  preview_state: PreviewState;
  revision: number;
  parent_preview_id: string | null;
  agent_intent: AgentIntent;
  editable_fields: Record<FieldPath, EditableFieldSpec>;
  risk_summary?: CampaignManageRiskSummaryEvent;
  campaign_diff?: CampaignManageCampaignDiffEvent;
  execution_plan?: CampaignManageExecutionPlanEvent;
  queue_result?: CampaignManageQueueResultEvent;
};
```

Integration with existing `CampaignManagePreviewPayload`: rather than defining `CampaignManageArtifactV2` as a separate parallel type, we add the seven new v2 fields (`artifact_kind`, `preview_state`, `revision`, `parent_preview_id`, `agent_intent`, `editable_fields`, plus the computed-from-context `preview_id` already present) **onto the existing payload type as optional properties**. The `CampaignManageArtifactV2` above is the named target — the existing `CampaignManagePreviewPayload` becomes that shape with all v2 fields optional. FE then treats `preview_state !== undefined` as the v2-artifact gate; artifacts emitted by pre-A2 BE still parse through the same type and flow into the v1 fallback render path.

### 2.2 Routing

- `/chat` route unchanged.
- `ChatShell` hosts `ChatPreviewPane`, which in v2 owns the mode switch: composer vs artifact.
- `WelcomeState.onPick("create", ...)` in v2 **no longer prefills chat input**. Instead it calls `ChatShell.setComposerOpen(true)` so the preview pane swaps its empty state for `<ComposerForm>`. Edit / Duplicate / Analyze quick actions keep existing prefill-chat behaviour.

### 2.3 SSE + workaround

BE emits artifact v2 through the existing `type: "preview"` SSE event. No new event type. The FE workaround `decomposePreviewBundle` (for tool_result extraction) stays — if BE emits v2 via SSE, FE prefers that; if only tool_result is available, the workaround extracts whatever fields are present and flags the artifact as v1-fallback.

---

## 3. Component tree & folder layout

```
src/features/global-chat/preview/
  ComposerForm.tsx                   (NEW A2)
  composer-field-registry.ts         (NEW A2)
  ChatPreviewEdit.tsx                (REWRITE A2)
  ChatPreviewDuplicate.tsx           (REWRITE A2)
  ChatPreviewCreate.tsx              (REWRITE A2)
  ChatPreview.tsx                    (MOD A2 — dispatch on artifact_kind)
  shared/
    ArtifactFrame.tsx                (NEW A2)
    AgentIntentHeader.tsx            (NEW A2)
    AgentIntentGate.tsx              (NEW A2)
    DiffDisplay.tsx                  (NEW A2)
    PreviewRiskHeatmap.tsx           (KEPT)
    PreviewAuditFooter.tsx           (MOD A2 — show revision + parent_preview_id)
    PreviewConfirmButton.tsx         (REWRITE A2 — gate from state machine)
    PreviewReasoning.tsx             (KEPT)
    PreviewCreativePreview.tsx       (KEPT)
    ErrorCard.tsx                    (KEPT — reused in 3 slots)
    InlineClarificationCard.tsx      (KEPT)
    risk-severity.ts                 (KEPT)
    preview-derivers.ts              (MOD A2 — adapt to v2 shape)
    preview-types.ts                 (KEPT)
  widgets/
    FieldWidgetRenderer.tsx          (NEW A2)
    TextWidget.tsx                   (NEW A2)
    NumberWidget.tsx                 (NEW A2)
    ToggleWidget.tsx                 (NEW A2)
    LockedDisplayWidget.tsx          (NEW A2)
  structural/                        (A3)
    StructuralChangeDialog.tsx       (NEW A3)
    ParentChainBanner.tsx            (NEW A3)
  state/
    preview-state-machine.ts         (NEW A2 — pure transitions)
    use-preview-state.ts             (NEW A2)
    use-validate-patch.ts            (NEW A3)
    use-structural-change.ts         (NEW A3)
  attribution/
    use-attribution-emit.ts          (NEW A3)

src/features/global-chat/
  shell/
    ChatPreviewPane.tsx              (MOD A2 — composer mode + state machine wire)
    ChatThread.tsx                   (MOD A2 — WelcomeState onPick composer trigger)
    WelcomeState.tsx                 (MOD A2 — Create quick action callback change)
    PreviewActionBar.tsx             (MOD A2 — state-machine-driven gating)
    PublishConfirmModal.tsx          (MOD A2 — include revision in submit body)
    ChatShell.tsx                    (MOD A2 — composer open state)
  global-chat-contract.ts            (MOD A2 — add v2 types)
  use-global-chat-messages.ts        (MOD A2 + A3 — parse v2 + validate wire)
  GlobalChatContext.tsx              (MOD A2 — composer open state + active v2 artifact)
```

No files are deleted during the rewrite; existing variant filenames stay with new contents. v1 fallback code inside each variant guards on `isV2` derived from `preview_state !== undefined`.

### 3.1 Primary responsibilities

| Component | Responsibility | Sprint |
|---|---|---|
| `ArtifactFrame` | Shared shell: header (variant label + preview_state + revision), agent intent slot, body slot, audit footer slot, error slot | A2 |
| `AgentIntentHeader` | Compact header with expand toggle (EDIT / DUPLICATE / CREATE phase 2) | A2 |
| `AgentIntentGate` | CREATE phase 1 full render — summary + assumptions + Confirm/Rebuild CTAs, never auto-skip | A2 |
| `ComposerForm` | 8-field form, client-validated, submit → POST composer endpoint | A2 |
| `FieldWidgetRenderer` | Dispatches `edit_widget` to the right widget component | A2 |
| `TextWidget` / `NumberWidget` / `ToggleWidget` | Whitelist widgets with dirty dot, reset-per-field, agent-suggested-value badge | A2 |
| `LockedDisplayWidget` | Blacklist read-only widget with lock icon + lock_reason tooltip; click → StructuralChangeDialog (A3) | A2 render, A3 wire |
| `DiffDisplay` | Before → [after] inline for EDIT variant changed fields | A2 |
| `preview-state-machine.ts` | Pure function `transition(state, event) → next_state` + valid transition table | A2 |
| `use-preview-state` | Hook wrapping state machine + dirty patch buffer + field errors + reset actions | A2 |
| `use-validate-patch` | Debounce 500ms buffer → `POST /api/v1/preview/{id}/validate` → update state | A3 |
| `StructuralChangeDialog` | Blacklist click → field picker → confirm → POST structural endpoint | A3 |
| `ParentChainBanner` | "Previous preview: <id>" banner after structural swap | A3 |
| `use-structural-change` | POST `/structural-change` + listen for new artifact via SSE + swap | A3 |
| `use-attribution-emit` | Fire-and-forget `preview_field_edited` + `preview_submitted` | A3 |

---

## 4. Data flow

### 4.1 Artifact v2 parse (A2)

`useGlobalChatMessages` SSE reader parses `type: "preview"` events into `CampaignManageArtifactV2`. The reader updates `GlobalChatContext.previewArtifacts[preview_id]`. `ChatPreviewPane` subscribes and dispatches to the correct variant based on `artifact_kind`, with a secondary gate for CREATE phase 1 vs 2:

- `artifact_kind === "create_preview"` + `source === "agent_brief_parse"` + `preview_state === "proposed"` + user has not yet confirmed intent → `<AgentIntentGate>` (phase 1)
- `artifact_kind === "create_preview"` + (`source === "composer_form"` OR user confirmed intent) → `<ChatPreviewCreate>` workspace phase 2
- `artifact_kind === "edit_preview"` → `<ChatPreviewEdit>` (diff render, no intent gate)
- `artifact_kind === "duplicate_preview"` → `<ChatPreviewDuplicate>` (3-tier split)

`intentConfirmed[preview_id]` is a session-local flag held in `GlobalChatContext` (not persisted across reloads — fresh load of the same artifact returns to phase 1, matching PRD §2.1 "force acknowledge" principle).

### 4.2 State machine (A2 render, A3 real transitions)

```
proposed ──(user edit whitelist field)──────▶ editing
editing  ──(debounce 500ms + validate 200)──▶ validated
editing  ──(validate 422)───────────────────▶ editing + field_errors inline
editing  ──(validate 409 revision conflict)─▶ reload artifact → proposed
editing  ──(user reset all)─────────────────▶ proposed
validated ──(user edit more)────────────────▶ editing (debounce restart)
validated ──(submit 200)────────────────────▶ locked
validated ──(submit 409 superseded)─────────▶ error banner, state unchanged
```

`preview-state-machine.ts` exports a pure `transition(state, event)` function and a type-safe `VALID_TRANSITIONS` table. `use-preview-state(artifact)` returns:

```ts
{
  state: PreviewState;
  revision: number;
  dirtyPatches: Record<FieldPath, { old: unknown; new: unknown }>;
  fieldErrors: Record<FieldPath, string>;
  dispatch(event: PreviewEvent): void;
  resetField(path: FieldPath): void;
  resetAll(): void;
}
```

In A2, widget edits dispatch `{type: "field_edit"}` which locally transitions `proposed → editing → validated` (via an immediate self-transition that mocks a validate response). In A3 the immediate-validated shortcut is removed and the real `use-validate-patch` drives transitions with the BE round-trip.

### 4.3 User interactions

| Action | Flow |
|---|---|
| Welcome "Create campaign" | `ChatShell.setComposerOpen(true)` → ComposerForm in preview pane |
| ComposerForm submit | POST composer endpoint → BE streams artifact → FE auto-closes composer, renders workspace |
| Edit whitelist field | Dispatch `field_edit` → local buffer → (A2 stub: immediate validated; A3 real: debounce + POST) |
| Reset per-field | Dispatch `field_reset(path)` → revert to `agent_suggested_value`, may transition back to `proposed` if no other dirty |
| Reset global | Confirm dialog (per Head of UA review note) → revert all → state `proposed`, revision unchanged |
| Click locked_display | A2: no-op toast "Coming in next release". A3: open `<StructuralChangeDialog>` |
| Rebuild | Send chat message (existing behavior) |
| Confirm & Publish | POST submit with `{preview_id, revision}` → 200 locks state; 409 renders "superseded" error card with "Reload preview" action |

### 4.4 Composer submit (A2)

```
ComposerForm state { game, market, objective, optimization_goal,
                     daily_budget, audience_id, creative_ref, status }
      │
      ▼ client validate (required, budget > 0)
      │
POST /api/v1/preview/composer
  Body: { workspace_code, ad_account_id, ...fields, source: "composer_form" }
      │
      ▼ BE streams artifact v2 via SSE
      │
useGlobalChatMessages parses → upsertPreviewArtifact
      │
      ▼
ChatPreviewPane detects artifact → composerOpen=false → <ChatPreviewCreate> phase 2
```

Loading state on the submit button. POST error → `<ErrorCard>` inside the composer form, form values preserved for retry.

### 4.5 Validate round-trip (A3)

```
user edits field
      │
      ▼
dispatch({type: "field_edit", path, new_value})
      │
      ▼
local buffer, state → editing
      │
      ▼ use-validate-patch debounce 500ms
      │
POST /api/v1/preview/{preview_id}/validate
  Body: { field_patches: [{path, new_value}...], revision }
      │
      ▼
  200 { preview_state: "validated", revision: N+1, risk_summary, field_errors: null }
    → state = validated, revision bump, clear buffer + errors
    → emit preview_field_edited per path
  422 { field_errors: { path: "msg" } }
    → state = editing, field_errors populated, dirty dots kept
  409 revision mismatch
    → refetch artifact via context, state = proposed, banner alert
```

### 4.6 Structural change (A3)

```
click LockedDisplayWidget
      │
      ▼ <StructuralChangeDialog>
      │
user confirms new_value
      │
      ▼
POST /api/v1/preview/{old_id}/structural-change
  Body: { field_path, new_value }
      │
      ▼
BE marks old artifact superseded (Redis) + compiles new artifact
   with parent_preview_id = old_id, revision = 0 → emits SSE
      │
      ▼
FE: transitional banner "Re-previewing…" ~1-2s
      │
      ▼
new artifact arrives → upsertPreviewArtifact(new_id) → pane swaps
      │
      ▼
<ParentChainBanner> renders with link to parent (v1: link non-interactive)
```

Submit on superseded artifact (e.g. from another tab) → 409 `PREVIEW_SUPERSEDED` → `<ErrorCard>` with "Reload preview" action.

### 4.7 Error slots

| Slot | Trigger | Render |
|---|---|---|
| Under field widget | client-side validation fail (non-numeric budget, name too long) | Red inline text |
| Pane top banner | BE 422 (multi-field errors) or 409 revision conflict | `<ErrorCard>` banner |
| Replace Confirm area | submit fail (`ASSET_NOT_READY`, `PREVIEW_SUPERSEDED`, etc.) | `<ErrorCard>` with retry CTA |

Error codes resolved via existing `V2_ERROR_MESSAGES` map. Retry CTA depends on code: superseded → "Reload preview", asset_not_ready → "Retry submit", other → "Rebuild via chat".

---

## 5. Variants detail

### 5.1 CREATE

**Agent path (chat brief)** — two-phase per PRD §2.1:

1. `<AgentIntentGate>` — summary + assumptions prominent, structure overview collapsed, CTAs "Confirm intent & open workspace" + "Rebuild".
2. On confirm: `intentConfirmed[preview_id] = true` → `<ChatPreviewCreate>` workspace phase 2 (same artifact, no new preview_id).

**Composer path (form)** — single-phase:

1. ComposerForm submit → BE emits artifact with `source: "composer_form"`.
2. FE skips intent gate based on source → renders workspace immediately.

**ComposerForm fields (v1, Option A):**

| Field | Widget | Source of options |
|---|---|---|
| Game / App | Select | `keys.apps` |
| Market / Country | Select multi | `keys.countries` |
| Objective | Select | Static enum (APP_INSTALLS, OUTCOME_APP_PROMOTION) |
| Optimization goal | Select | Static enum (APP_INSTALLS, OFFSITE_CONVERSIONS, VALUE) |
| Daily budget ($) | Number | Client: positive integer |
| Saved audience | Select | BE catalog endpoint (confirm with BE; fallback empty list with "none" option) |
| Creative pack | Select | Existing `getListAssetsApi` |
| Status | Toggle | Default ACTIVE |

Client validation: all required; budget > 0. Name is not user-input — BE generates the 11-token name from field values.

### 5.2 EDIT

Single-phase workspace. Render rules:

- `<AgentIntentHeader>` compact at top.
- Campaign header with name locked (per PRD §2.2 — name edit via chat only).
- Unchanged adsets collapse by default.
- Changed adsets expand with `<DiffDisplay>` for each `campaign_diff.data.changed_fields` entry.
- Fields absent from `changed_fields` render as normal editable widgets (user can tweak further).

### 5.3 DUPLICATE

Single-phase workspace with 3-tier split derived from `editable_fields[path].lock_reason`:

| Tier | Source filter | Render |
|---|---|---|
| PRESERVED | `lock_reason === "preserve_pattern"` | Read-only list block with "pattern" framing copy |
| ADAPTED (inline) | no `lock_reason` | Normal editable widgets via FieldWidgetRenderer |
| STRUCTURAL (locked) | `lock_reason === "structural_field"` | LockedDisplayWidget, click → StructuralChangeDialog (A3) |

Plus a "Needs decision" block if `artifact.agent_intent.ambiguities?.length > 0`. v1 decision: chat-only override (no inline picker).

---

## 6. Testing strategy

### 6.1 Vitest unit

A2:
- `preview-state-machine.test.ts` — valid transitions exhaustively enumerated; invalid transitions rejected by the pure function.
- `use-preview-state.test.ts` — dispatch + reset-per-field + reset-all semantics.
- Widget tests (`TextWidget.test.tsx`, `NumberWidget.test.tsx`, `ToggleWidget.test.tsx`, `LockedDisplayWidget.test.tsx`): dirty dot toggles, reset-per-field reverts to agent_suggested_value, agent-suggested-value badge visible.
- `FieldWidgetRenderer.test.tsx` — dispatch by `edit_widget` to the right widget.
- `AgentIntentGate.test.tsx` — phase 1 render + Confirm callback + Rebuild callback.
- `AgentIntentHeader.test.tsx` — compact toggle + expanded render.
- `DiffDisplay.test.tsx` — before → after rendering.
- `ComposerForm.test.tsx` — required field validation + submit payload matches expected shape.

A3:
- `use-validate-patch.test.ts` — debounce 500ms batching multi-field edits; 200 / 422 / 409 response paths.
- `use-structural-change.test.ts` — POST + swap flow, parent_preview_id link.
- `StructuralChangeDialog.test.tsx` — confirm + cancel semantics.
- `use-attribution-emit.test.ts` — preview_field_edited fires once per validate-success; preview_submitted fires once on state → locked.

### 6.2 Cypress E2E

A2:
- `composer-create-flow.cy.ts` — click Welcome "Create campaign" → form visible in preview pane → fill required → submit → workspace renders with artifact_kind=create_preview.
- `edit-preview-diff.cy.ts` — mock edit artifact with changed_fields daily_budget → DiffDisplay shows before → after.
- `duplicate-3tier-split.cy.ts` — mock duplicate artifact → PRESERVED / ADAPTED / STRUCTURAL sections render with correct fields each.

A3:
- `inline-edit-validate.cy.ts` — edit budget field → 500ms debounce → mock validate 200 → state moves to validated, Confirm button enables.
- `structural-change.cy.ts` — click locked objective → dialog → mock structural endpoint returns new artifact → pane swaps, ParentChainBanner visible.
- `publish-revision-conflict.cy.ts` — submit with stale revision → mock 409 → ErrorCard renders with "Reload preview" action.

### 6.3 Manual smoke

Each sprint end:
- Load a chat session → receive artifact v2 → verify variant renders correctly.
- Widget dirty dot, per-field reset, global reset.
- Composer submit end-to-end with real BE.
- (A3) inline edit round-trip — timing under 500ms after BE validate response.
- (A3) structural change for objective field — parent chain banner visible.

---

## 7. Rollout

### 7.1 Feature flag

`NEXT_PUBLIC_PREVIEW_V2_ENABLED` (env var, default `false` in prod, `true` in dev).

ChatPreview dispatcher:

```tsx
const v2Enabled = process.env.NEXT_PUBLIC_PREVIEW_V2_ENABLED === "true";
const isV2Artifact = bundle.preview_state !== undefined;
if (v2Enabled && isV2Artifact) renderV2Variant();
else renderV1Variant();
```

### 7.2 Sequence

1. A2 lands with flag off in prod → users continue seeing v1 readonly gate.
2. Dev + QC exercise v2 with flag on in those environments.
3. A3 lands with BE endpoints live in qc.
4. QC smoke passes → flip flag on in prod.
5. Monitor 1 week for regressions → remove v1 code paths + flag itself.

Rollback at any stage: flag off. No data migration, no state cleanup needed.

### 7.3 Backward compat

Artifacts arriving during rollout without v2 fields (BE hasn't finished migration for that artifact type) automatically fall through to v1 renderers. This keeps FE safe while BE is mid-deploy.

---

## 8. Out-of-scope (defer v1.1 per PRD §9)

- Multi-user collaborative edit
- Offline edit + sync
- Undo/redo stack per-field (v1 has per-field + global reset only)
- Batch variations BL-010 (Split by Adset/Ad Group multi-entry)
- Creative editor inline (upload/swap asset)
- Parent chain read-only modal viewer (v1 renders the link but click is a no-op)
- Inline picker for DUPLICATE "Needs decision" simple cases (v1 is chat-only override)
- Intent-gate "trust shortcut" for senior users (v1 always gates agent path)
- Mobile responsive preview pane

---

## 9. BE dependencies checklist

| Dep | Sprint | Owner | Status |
|---|---|---|---|
| Artifact v2 shape emitted over SSE (all fields populated for create/edit/duplicate) | A2 | BE | Coordinate |
| Composer endpoint `POST /api/v1/preview/composer` | A2 | BE | Confirm endpoint name + payload shape |
| Saved-audience catalog endpoint (ComposerForm option source) | A2 | BE | Confirm endpoint or accept empty-list fallback |
| BL-009 `optimization_goal` structural guard | A1 (standalone) | BE | Ship before A3 |
| `POST /api/v1/preview/{id}/validate` (Option B) | A3 | BE | Committed, ~1 day |
| `POST /api/v1/preview/{id}/structural-change` | A3 | BE | Committed, ~1 day |
| Submit endpoint revision verification (409 on mismatch) | A3 | BE | Committed, ~2h |
| `PREVIEW_SUPERSEDED` error code in PRD-04 V2 map | A3 | BE | Committed, ~1h |
| Parent chain depth cap BL-011 | A3 | BE | Committed, ~2h |
| Attribution event schema (`preview_field_edited`, `preview_submitted`) | A3 | Data Lead | Defer to PRD-05 [SEC-CHAT-13] patch |

FE starts A2 immediately; A3 starts once BE confirms endpoints are live in qc.

---

## 10. Open issues (non-blocking)

- **Composer endpoint name** — FE assumes `POST /api/v1/preview/composer`. Confirm with BE before A2 lands.
- **Saved-audience catalog source** — ComposerForm needs the option list. Fall back to empty + "select none" if endpoint not ready.
- **Parent chain viewer** — PRD §6.3 suggests opening parent in a read-only view; v1 ships the link non-interactive. Acceptable per PRD §9 deferral.
- **Senior-user "trust" shortcut for intent-gate** — CPO concern in PRD §12.1. Track `intent_gate_time_ms` + `intent_gate_rebuild_rate` via the attribution stream once PRD-05 [SEC-CHAT-13] patch lands; revisit in v1.1 if rebuild rate < 5%.
