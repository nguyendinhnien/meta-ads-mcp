# Preview Pane Compact Layout + Composer Chat Sync + Composer App/Page Pickers

**Date:** 2026-04-19
**Scope:** A2 post-integration polish (FE only except for tracking a BE contract change on composer spec — app_code / page_code)

## Goal

Tidy three rough edges observed during composer smoke:

1. **Composer bypass leaves the chat thread on Welcome state** with stale quick-action buttons, even though the user already produced an artifact. The chat history should reflect the composer action so Welcome collapses and any follow-up turn rides on visible context.
2. **Preview pane feels cluttered** after an artifact lands — 7 stacked sections, many auto-generated / redundant rows (e.g. locked `campaign_name`, hardcoded `objective`, `status` duplicated with the composer switch). Narrow pane → lots of scrolling, low scan value.
3. **BE added two required composer fields** (`app_code`, `page_code`) on `POST /api/v1/preview/create`. Composer form currently doesn't collect them, so every submit 422s until FE ships pickers.

## Non-Goals

- Bi-directional chat ↔ preview linking (field chips, edit signal, inline clarification) — tracked as a separate "immersive sync" spec, needs BE prompt + schema support.
- Restructuring the SSE event pipeline or BE artifact shape.
- Any wording / copy changes in the existing chat flow (agent_brief path) beyond what's needed to render synthetic messages consistently.
- Validation of current composer session_id sharing — separately verified in browser DevTools; if a regression surfaces, fix outside this spec.

## Feature 1 — Synthetic chat turn after composer submit

### Behaviour

After `POST /api/v1/preview/create` resolves successfully and FE upserts the artifact:

1. Append two `ChatMessage` entries to the active session's message list:
   - **User bubble** — 1-line summary followed by a bullet spec dump.
   - **Assistant bubble** — 1-line confirmation naming the artifact id + follow-up invitation.
2. Welcome state collapses because `messages.length > 0`.
3. Next `sendMessage` call includes these turns in `outgoing` history sent to BE, so the agent has an in-history record in addition to the session-level artifact.
4. Messages persist to localStorage via the existing persist effect. Session title backfill (`New chat` → first user message slice) strips trailing newlines so the sidebar row reads the 1-line summary only — update the existing backfill to take `content.split("\n", 1)[0].slice(0, 40)` instead of raw `content.slice(0, 40)`.

### Message content (Vietnamese, matching current tone)

**User bubble** (first line = title source):

```
Composer · CREATE · {game_name} · {country_codes.join(", ")} · ${adset_daily_budgets.join(",")}/day
- Game: {game_name} ({game_id})
- Market: {country_codes.join(", ")}
- Objective: {objective}
- Optimization: {optimization_goal}
- Adset budgets: ${adset_daily_budgets.join(", ")}/day
- Audiences: {audience_names or ids}
- Creatives: {creative_names or codes}
- Status: {status}
```

**Assistant bubble:**

```
Đã build preview `{artifactId}`. Anh muốn chỉnh gì hoặc hỏi thêm về preview này không?
```

### Data flow

```
ComposerForm.onSubmit(spec)
  → ChatShell.handleComposerSubmit(spec)
    → createChatSession (if ref empty) → agentSessionIdRef = session_id
    → submitComposerCreate → ArtifactOut
    → artifactOutToPayload → CampaignManagePreviewPayload
    → upsertPreviewArtifact + setActivePreviewId   [existing]
    → buildComposerTurn(spec, labels, previewId) → { user, assistant }   [NEW]
    → appendMessages([user, assistant])   [NEW hook method]
```

### Components

| File | Change |
|---|---|
| `src/features/global-chat/preview/composer-submit.ts` | Add pure helper `buildComposerTurn(spec, labels, artifactId)` returning `{ user: ChatMessage, assistant: ChatMessage }`. |
| `src/features/global-chat/use-global-chat-messages.ts` | Expose new `appendMessages(msgs: ChatMessage[])` from the hook's return value. Internally `setMessages(prev => [...prev, ...msgs])`. Persist effect picks up the change via existing `[messages]` dep. |
| `src/features/global-chat/shell/ChatShell.tsx` | After `setActivePreviewId(payload.previewId)` inside `handleComposerSubmit`, call `appendMessages(buildComposerTurn(spec, labels, payload.previewId))`. |

### Edge cases

- **Second composer submit in same session** — append another pair; history becomes `[pair1, pair2, ...]`. Welcome already gone; title unchanged (first user message still drives title backfill).
- **Session switch before BE response returns** — `agentSessionIdRef.current = null` fires from the session-switch effect; composer submit still uses the session id it captured locally earlier; the resulting turns get persisted to the new active session only if the `appendMessages` call happens after the switch. Accept race: composer UX was closed on switch anyway, so this is a rare ordering edge and will land harmlessly.
- **Fetch failure** — existing catch surfaces toast; no synthetic messages appended on failure.
- **Intent rendering** — the composer path has `agent_intent.source = "composer_form"`, so `ChatPreviewCreate` skips the intent-gate and lands directly in workspace mode (already covered).

### Tests

- Unit test `buildComposerTurn`:
  - Returns `{ user, assistant }` both with `role`, `content`, `isStreaming: false`.
  - User content first line matches the title format (`Composer · CREATE · {game} · ...`).
  - User bullet lines include all 8 spec fields (game, market, objective, opt, budget, audience, creative, status).
  - Assistant content contains the artifact id.
  - Handles multi-value arrays (country_codes[2]) by joining with `, `.

## Feature 2 — Compact preview layout

### Behaviour (applies to CREATE / EDIT / DUPLICATE workspace modes)

Three changes stack inside the existing `ArtifactFrame` children:

**A. Group editable_fields by entity tier.** Parse each `FieldPath` prefix:

- `campaigns[*]` → `Campaign` group
- `adsets[*]` → `Adsets` group
- `ads[*]` → `Ads` group
- Anything else → `Other` group

Each group renders a collapsible section:

```
▼ Campaign  ·  3 fields
    [ widget: campaigns[0].daily_budget ]
    [ widget: campaigns[0].status ]
    [ widget: campaigns[0].objective ]
▶ Adsets  ·  4 fields
▶ Ads  ·  2 fields
```

- Default expanded: `Campaign` only. Others start collapsed to save vertical space.
- Fields with `lock_reason === "auto_generated"` (e.g. `campaigns[0].name`) hide from the main list. A muted 1-line `n auto-generated fields (click to reveal)` renders at the group footer; click reveals them read-only. Fields with `lock_reason === "edit_via_chat"` or `"structural_field"` remain visible in the main list — only `auto_generated` is collapsed away.
- DUPLICATE variant's existing preserved/adapted/structural tiers take precedence — those sections replace the entity-tier grouping for DUPLICATE only.

**B. One-line RiskHeatmap when all-green.** Current heatmap unconditionally renders totals grid + drift/threshold badges + reasons list + execution-plan notice. When:

- `blocked_reasons` is empty OR only contains `manual_confirm_required`, AND
- `warnings` is empty OR absent,

render a compact strip instead:

```
🟢 Validation pass · 1 campaign · 1 adset · 1 ad · drift: clean
```

Otherwise fall back to the full heatmap card (unchanged).

**C. One-line AuditFooter.** Replace the current 3-row layout with:

```
art_8b30130ac438… · TTL 29m · fp 4f3a… · rev 0
```

- Monospace, muted, truncated preview/fingerprint with `title` for full on hover.
- Rebuild button stays as an icon-only tiny button at the right.
- `parent_preview_id` chain indicator moves into the same line as `· parent art_xx…` when present.

### Components

| File | Change |
|---|---|
| New: `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx` | Groups + collapse logic. Takes `fields: Record<FieldPath, EditableFieldSpec>`, `onEdit`, `onReset`, `onLockedClick`, `previewState` (for error map + edit dispatch). Renders 3-4 collapsible sections. |
| `src/features/global-chat/preview/ChatPreviewCreate.tsx` | Replace inline `Object.entries(bundle.editable_fields).map(...)` loop with `<EditableFieldsGroups />`. |
| `src/features/global-chat/preview/ChatPreviewEdit.tsx` | Same swap. Keep the changed-field diff rendering (diff vs widget) — pass a `changedPaths: string[]` prop so the group component can render `DiffDisplay` for touched fields. |
| `src/features/global-chat/preview/ChatPreviewDuplicate.tsx` | Leave tier split (preserved / adapted / structural) unchanged; this variant's grouping is semantic, not structural. |
| `src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx` | Add early-return compact render when heatmap is all-green with no warnings. |
| `src/features/global-chat/preview/shared/PreviewAuditFooter.tsx` | Collapse to single row; keep props unchanged. |

### Tests

- `EditableFieldsGroups` unit:
  - Groups fields by path prefix correctly.
  - `auto_generated` fields hidden behind the expander.
  - Default expansion state: Campaign open, Adsets + Ads collapsed.
  - Click toggles open/close.
  - Respects `changedPaths` (renders diff for those).

- `PreviewRiskHeatmap` unit:
  - Compact render when blocked_reasons == [] && warnings == [].
  - Compact render when blocked_reasons == ["manual_confirm_required"].
  - Full render when any RED reason present.

- `PreviewAuditFooter` unit:
  - Single-line output; long previewId/fingerprint truncate with `title`.

## Feature 3 — Composer App + Page pickers

### Contract change (already shipped BE-side)

`POST /api/v1/preview/create` now requires two additional fields inside `spec`:

```jsonc
{
  "spec": {
    // existing fields (game_id, country_codes, objective, ...)
    "app_code":  "app_nxd9rupw0z5h8rihfo72xzyhq",   // required — string app_<26chars>
    "page_code": "page_abd7r768allzpntq35lvyr42s"   // required — string page_<26chars>
  }
}
```

Validation errors surfaced by BE (422):

- `spec.app_code is required` / `app_code '<x>' not in workspace '<ws>'`
- `spec.page_code is required` / `page_code '<x>' not in workspace '<ws>'`

### Behaviour

Two new dropdowns in `ComposerForm`, placed after Market and before Saved audience (so the user picks the target app + page before picking targeting assets):

```
Game                [ dropdown ]
Market              [ dropdown ]
App *               [ dropdown ]  ← NEW
Page *              [ dropdown ]  ← NEW
Optimization goal   [ dropdown ]
Daily budget ($)    [ number   ]
Saved audience      [ dropdown ]
Creative pack       [ dropdown ]
Status              [ switch   ]
```

Both fields are required; Build preview stays disabled until both are non-empty (extends the existing `canSubmit` predicate).

### Data source

Reuse the keys provider that `useComposerCatalog` already hydrates on mount (`getGeneralDataApi` populates `keys.apps` + `keys.pages`). No new API call needed — the general data fetch returns the same records as `/v1/apps/` and `/v1/pages/` dedicated endpoints.

### Filter rules

- **Apps:** filter by workspace. Source shape in keys: `{ appCode, name, platform, applicationId, haveEvent, workspaceCode }`. Keep only apps where `app.workspaceCode === workspaceCode` if the field is present; otherwise fall back to the full list (tool-mode `campaign-creator` currently renders the full list without workspace filter because the endpoint already scopes by workspace; follow the same pattern).
- **Platform consistency:** the Fb campaign creator keeps one platform per campaign (`storeAppInfo.platform` drives `is_skadnetwork_attribution`). We don't have a separate `platform` picker — the selected app's `platform` is the source of truth. Display the platform inline in the option label (`Cacheta ZingPlay – Pife (Android)`) so the user sees what they're picking. BE enforces the iOS/Android coherence rule server-side; FE does not pre-filter.
- **Pages:** filter by workspace. Shape: `{ pageCode, name, pageId, instagramUserId, workspaceCode? }`. Same fallback semantics as apps.

### Option rendering

- App: `<option value={a.appCode}>{a.name} ({a.platform})</option>`.
- Page: `<option value={p.pageCode}>{p.name}</option>`.
- If list is empty → placeholder reads `No apps available in this workspace` / `No pages available in this workspace`, select disabled.

### ComposerSpec type extension

```ts
export type ComposerSpec = {
  game_id: string;
  country_codes: string[];
  objective: string;
  optimization_goal: string;
  adset_daily_budgets: number[];
  campaign_daily_budgets?: number[] | null;
  saved_audience_ids: string[];
  creative_pack_ids: string[];
  status: "ACTIVE" | "PAUSED";
  app_code: string;   // NEW
  page_code: string;  // NEW
};
```

### Components

| File | Change |
|---|---|
| `src/features/global-chat/preview/ComposerForm.tsx` | Add `apps` + `pages` props (shape: `{ code, name, platform? }[]`). Add two `useState` + two `<select>` blocks. Extend `canSubmit` + `handleSubmit` payload. |
| `src/features/global-chat/preview/ComposerForm.test.tsx` | Update the "renders N fields" test to assert presence of `App` + `Page` labels. Update the submit payload expectation to include `app_code` + `page_code`. |
| `src/features/global-chat/preview/use-composer-catalog.ts` | Extend returned catalog with `apps` + `pages` derived from `keys.apps` / `keys.pages` (already hydrated); filter by workspace when the data has that field. |
| `src/features/global-chat/shell/ChatShell.tsx` | Pull `apps` + `pages` from the hook and thread through `ChatPreviewPane` → `ComposerForm`. Include app/page names in `labels` for intent summary. |
| `src/features/global-chat/shell/ChatPreviewPane.tsx` | Pass-through `apps` + `pages` props. |
| `src/features/global-chat/preview/composer-submit.ts` | `deriveComposerIntent` adds an `App: {name}` + `Page: {name}` line to assumptions when provided via labels. |

### Tests

- `ComposerForm` unit:
  - Renders App + Page select with option labels from props.
  - Build preview disabled when app_code empty.
  - Build preview disabled when page_code empty.
  - Submit payload contains `app_code` + `page_code`.
- `useComposerCatalog` unit / integration:
  - Exposes apps + pages derived from keys.
- `composer-submit` unit:
  - `deriveComposerIntent` includes App + Page lines when labels supplied.
  - Builds body with `app_code` + `page_code` in spec.

### Edge cases

- **Workspace switch while composer open:** current effect already resets composer + session on `activeSessionId` change; apps/pages re-derive from keys automatically. No extra wiring.
- **Cold /chat entry with empty keys.apps:** `getGeneralDataApi` fetch in `useComposerCatalog` populates on mount. Same loading semantics as games/countries — select shows placeholder until fetch lands; Build preview disabled until populated.
- **App has platform mismatch with eventual objective:** BE 422 surfaces; error-detail parser already unwraps `{detail: "..."}` shape into the toast.

## Flag gating

Both features ride the existing `NEXT_PUBLIC_PREVIEW_V2_ENABLED` flag — they only render inside the V2 paths that the flag already gates. No new flags introduced.

## Rollout

1. Ship **Feature 3** first — composer pickers. Composer is 422-blocked until these fields land; unblocks QC of the whole A2 flow.
2. Ship **Feature 1** (synthetic turn) next. Small, isolated, low risk.
3. Ship **Feature 2** (compact layout) last. Larger visual delta — smoke check each variant.
4. All three land on `feature/agent-20260420` behind the existing `NEXT_PUBLIC_PREVIEW_V2_ENABLED` flag.

## Open questions (decide during writing-plans)

- Should the compact RiskHeatmap reveal full detail on click (expand back to current card), or stay permanently compact? Lean toward stay-compact: if user wants detail they can open devtools, and the full card re-renders the moment any RED reason appears.
- Should `EditableFieldsGroups` remember its expansion state across re-renders of the same artifact (useRef) or reset on rev bump? Lean toward reset on rev bump: fresh artifact = fresh view.

## Out of scope (follow-up specs)

- **Immersive sync (L1/L3):** field reference chips in agent bubbles + inline clarification in preview pane. Own spec once BE confirms prompt + ambiguity.field contract.
- **L2 edit signal, L4 shimmer, L5 micro-commentary, L6 hover link:** deferred polish.
