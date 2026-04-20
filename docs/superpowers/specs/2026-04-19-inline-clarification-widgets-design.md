# Inline Clarification Widgets — Design

**Date:** 2026-04-19

**Goal:** Replace the agent's text-list "pick one" chat prompts with inline, typed input widgets (chip/dropdown/multi-select/asset modal/number-with-suggest) rendered in the chat bubble. Same pane as today (`ChatThread` tail). Preview pane stays stable as the "receipt being assembled".

---

## 1. Motivation

Agent iteration today forces the user to type back answers in free-form text even when the question is structured ("pick a creative", "confirm budget", "which structure mode"). The preview pane sits on an "Agent đang làm việc…" placeholder because no artifact is ready. That mismatch hurts:

- Users must match a creative by typing a name or index; visual picking is faster and less error-prone.
- Budget suggestions from the agent require a round-trip typed reply — a one-tap "Use suggest" would be cleaner.
- Multi-select cases (audience, market) are painful in chat — too many items to list + pick by name.

Goal: Turn every recurring "agent needs structured input" moment into an inline widget the user fills, with BE signaling the widget kind via the existing `clarification_request` channel.

---

## 2. Scope

**In scope:**

- Extend `ClarificationRequest` with optional `widget`, `options_source`, `multiple`, `allow_custom`, `suggest_value`, `context.field`.
- Extend `clarification_response` with a typed `value` union.
- New folder `src/features/global-chat/preview/shared/widgets/` hosting:
  - `ClarificationWidget.tsx` (dispatcher + common shell)
  - `ChoiceWidget.tsx` (single/multi/custom — replaces `InlineClarificationCard`)
  - `AssetPickerWidget.tsx` (wraps existing `AssetPickerField`)
  - `NumberSuggestWidget.tsx` (input + `Use suggest` chip)
- Delete `InlineClarificationCard.tsx` once `ChoiceWidget` carries its behavior.
- Widen `sendClarificationResponse` signature to accept a typed value.

**Out of scope:**

- Inline widgets attached to a SPECIFIC past message (widget only attaches to the pending clarification at tail, same as today).
- Multi-clarification queue. One at a time.
- Free-form ad-copy editor. Use chat text or the receipt's editable fields.
- Creative upload inside the picker (Media Browser already supports upload, no new surface).
- Preview-pane variant of the picker (A from prior brainstorm — rejected in favor of inline).

---

## 3. BE coordination

BE ships an extension to the `clarification_request` event and the `clarification_response` body. Until BE ships, FE legacy path handles requests without `widget` exactly as today.

### 3.1 Request shape (extended)

```ts
export type ClarificationRequest = {
  // existing
  request_id: string;
  question: string;
  severity: "critical" | "soft";
  options?: Array<{ id: string; label: string; description?: string; default?: boolean }>;

  // new — widget kind (omit → "choice")
  widget?: "choice" | "asset_picker" | "number_suggest";

  // new — for widget="choice"
  options_source?: "audiences" | "countries" | "platforms";
  multiple?: boolean;
  allow_custom?: boolean;

  // new — for widget="number_suggest"
  suggest_value?: number;

  // new — echo-back so BE knows which field was answered + cross-field filters
  context?: {
    field?: string;
    // Cross-field filter applied by the widget. Opaque shape, interpreted
    // per widget kind. V1 supports one case:
    // - audience_select (widget="choice" + options_source="audiences"): reads
    //   filter_by.country_codes to mark audiences whose targeting doesn't
    //   match the picked markets as disabled with a "No matching countries"
    //   reason (legacy tools behavior, see src/lib/utils.ts:1645 validSavedAudiences).
    filter_by?: {
      country_codes?: string[];
    };
  };
};
```

### 3.2 Response shape (extended)

```ts
type ClarificationResponseValue =
  | { kind: "choice";          choice_ids: string[]; custom?: string }
  | { kind: "asset_picker";    asset_codes: string[] }
  | { kind: "number_suggest";  amount: number };

// Body sent via /agent/chat:
clarification_response: {
  request_id: string;
  value: ClarificationResponseValue;
}
```

### 3.3 BE-facing examples

```json
// Budget with AI suggest
{
  "request_id": "req_1",
  "question": "Daily budget cho adset này?",
  "severity": "soft",
  "widget": "number_suggest",
  "suggest_value": 50,
  "context": { "field": "adsets[0].daily_budget" }
}

// Asset pick (Media Browser)
{
  "request_id": "req_2",
  "question": "Anh chọn creative nào cho campaign này?",
  "severity": "critical",
  "widget": "asset_picker",
  "context": { "field": "ads[*].creative_ref" }
}

// Structure mode (BE-supplied options)
{
  "request_id": "req_3",
  "question": "Chia campaign theo cách nào?",
  "severity": "critical",
  "widget": "choice",
  "options": [
    { "id": "A", "label": "A — Single campaign", "description": "1 campaign · 1 adset · N ads" },
    { "id": "B", "label": "B — Split by Ad Group", "description": "1 campaign · N adsets · 1 ad mỗi adset" }
  ],
  "context": { "field": "campaign_structure_mode" }
}

// Audience multi-select (FE catalog, cross-field filtered by earlier market pick)
{
  "request_id": "req_4",
  "question": "Chọn audience cho adset này",
  "severity": "soft",
  "widget": "choice",
  "options_source": "audiences",
  "multiple": true,
  "context": {
    "field": "adsets[0].saved_audience_ids",
    "filter_by": { "country_codes": ["US", "UK"] }
  }
}

```

When `filter_by.country_codes` is omitted the widget treats every audience as valid (same as legacy composer behavior).

### 3.4 Backcompat

A `clarification_request` without a `widget` field renders identically to today (chips if ≤6 options, dropdown otherwise, single-select only, no custom). FE legacy callers still send `{ request_id, choice: "<id>" }` alongside the new `value` field during the transition so BE can handle both until migration is complete.

---

## 4. Widget catalog

### 4.1 `choice` — unified chip / multi / dropdown / custom

Covers ~90% of cases: legacy chips, platform, structure mode, audience, market, any single/multi/custom list pick.

**Props (from request):**
- `options` (explicit) OR `options_source` in `{"audiences" | "countries" | "platforms"}` (FE resolves from `useKeys()` filtered by workspace).
- `multiple: boolean` → multi-select UI.
- `allow_custom: boolean` → shows `Khác: [___]` input below the list.
- `options[n].default: true` → pre-selected on mount.

**Render rules:**
- Single-select, ≤6 options → chips row.
- Single-select, >6 options → dropdown.
- Multi-select (any count) → checkbox list with max-height scroll.
- `allow_custom` → "Khác: [___]" text input appended.
- Disabled options render greyed out / non-clickable with a small red `disabled_reason` after the label (do NOT hide them — legacy tool UX so user knows *why* an expected option is missing).

**Cross-field filtering (V1 — audiences only):**
When `options_source === "audiences"` and `context.filter_by.country_codes` is set, FE runs each audience through the shared `validSavedAudiences(audience, { countries })` util in `src/lib/utils.ts:1645`. Audiences whose `targeting.geo_locations` countries don't match the picked codes become `disabled: true` with `disabled_reason: "No matching countries"` (exact legacy text + behavior). Matching audiences stay enabled.

**Confirm ready:**
- Single: one ENABLED `choice_id` picked OR non-empty custom text.
- Multi: ≥1 ENABLED `choice_id` picked OR non-empty custom text.
- Disabled options cannot be picked, so they never count toward ready.

**Submit payload:**
```ts
{ kind: "choice", choice_ids: string[], custom?: string }
```

**Chat label summary** (shown as user's reply message):
- Single choice → that option's label (or custom text verbatim).
- Multi → first 2 labels + "…" if more; or `"3 items selected"` when > 3.

### 4.2 `asset_picker` — Media Browser modal

Thin wrapper around existing `AssetPickerField` (previous sprint). Wraps in widget shell with Confirm button.

**Confirm ready:** ≥1 asset selected.

**Submit payload:**
```ts
{ kind: "asset_picker", asset_codes: string[] }
```

**Chat label summary:** `"Chọn N creatives · <first 2 names>"`

### 4.3 `number_suggest` — budget / bid with AI hint

**Props (from request):**
- `suggest_value: number` — pre-fills input and renders a `Use suggest ($X)` chip.

**Render rules:**
- Number input with `$` prefix.
- `Use suggest ($50)` chip — clicking resets input to `suggest_value`.
- Input pre-fills with `suggest_value` on mount.

**Confirm ready:** `amount > 0`.

**Submit payload:**
```ts
{ kind: "number_suggest", amount: number }
```

**Chat label summary:** `"$X/day"`

---

## 5. Component architecture

### 5.1 File map

```
src/features/global-chat/preview/shared/widgets/
├── ClarificationWidget.tsx          (dispatcher + common shell)
├── ClarificationWidget.test.tsx
├── ChoiceWidget.tsx                 (single/multi/custom)
├── ChoiceWidget.test.tsx
├── AssetPickerWidget.tsx            (wraps AssetPickerField)
├── AssetPickerWidget.test.tsx
├── NumberSuggestWidget.tsx          (number input + suggest chip)
├── NumberSuggestWidget.test.tsx
└── clarification-value.ts           (type definitions + summary label helpers)
```

To be deleted after migration:
- `src/features/global-chat/preview/shared/InlineClarificationCard.tsx`
- `src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx`

### 5.2 Dispatcher contract

```ts
interface ClarificationWidgetProps {
  request: ClarificationRequest;
  onSubmit: (requestId: string, label: string, value: ClarificationResponseValue) => void;
  onCancel: () => void;
}
```

Dispatcher renders:
- Severity-colored border (destructive for `"critical"`, yellow-ish for `"soft"`).
- Question header (🤔 + request.question).
- A widget body based on `request.widget` (defaults to `"choice"` when omitted).
- Cancel button at footer (clears the pending clarification).

Each widget body owns its own Confirm button since "ready" conditions differ. Widget body calls a shared `onConfirm(label, value)` prop that the dispatcher wires to `onSubmit(requestId, label, value)`.

### 5.3 Data flow

```
BE stream → clarification_request event
  └── useGlobalChatMessages.setClarificationRequest(req)
        └── ChatShell passes req + callbacks to ChatThread
              └── ChatThread renders <ClarificationWidget> at tail
                    ├── request.widget = "choice"         → <ChoiceWidget>
                    ├── request.widget = "asset_picker"   → <AssetPickerWidget>
                    └── request.widget = "number_suggest" → <NumberSuggestWidget>

User submits widget
  └── widget.onConfirm(label, value)
        └── ClarificationWidget.onSubmit(requestId, label, value)
              └── ChatShell.handleClarificationSubmit(requestId, label, value)
                    └── setClarificationRequest(null)
                    └── sendClarificationResponse(requestId, label, value)
                          └── POST /agent/chat
                                body.clarification_response: { request_id, value }
                                body.message: label   // shows in chat as user's reply
                                └── BE resumes with the typed value
```

### 5.4 Hook signature widening

Current:
```ts
sendClarificationResponse(requestId: string, choiceLabel: string, choiceId: string)
```

New:
```ts
sendClarificationResponse(
  requestId: string,
  label: string,
  value: ClarificationResponseValue,
)
```

One caller (`ChatShell`); updated in the same PR.

### 5.5 Options source wiring (for `choice`)

When `request.options_source` is set, `ChoiceWidget` ignores `request.options` and resolves the list internally:

- `"audiences"` → `useKeys().keys.audiences ?? []` filtered by `workspace.manageAudienceIds` (existing filter pattern in `use-composer-catalog.ts`).
- `"countries"` → `useKeys().keys.countries ?? []` filtered by `workspace.manageCountries`.
- `"platforms"` → hardcoded `[{ id: "ios", label: "iOS" }, { id: "android", label: "Android" }, { id: "both", label: "Cả hai" }]`.

Unknown `options_source` → fall back to explicit `options` if provided, else empty list (renders Cancel-only state — defensive).

**`ChoiceOption` shape** (used internally by the widget):
```ts
type ChoiceOption = {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;         // set by FE cross-field filter OR BE-supplied options
  disabled_reason?: string;   // short red text shown after label when disabled
};
```

When `options_source === "audiences"` + `context.filter_by.country_codes` is present, the resolver annotates each item with `disabled`/`disabled_reason` by calling `validSavedAudiences(audience, { countries })` from `src/lib/utils.ts`. BE-supplied options (via `request.options`) may also carry these fields — honored directly.

---

## 6. Error handling + fallbacks

- `widget` omitted or unrecognized → dispatcher treats as `"choice"` (legacy).
- `options_source` unresolved (catalog not hydrated yet) → render a loading spinner inside the widget body; Confirm disabled.
- `number_suggest` with `suggest_value` missing → input starts empty; no suggest chip; same Confirm rules.
- `asset_picker` with Media Browser modal fetch error → upstream toast (already handled by `AssetBrowser`), widget body shows the open-modal trigger as today.
- BE's new `value` body causes a 4xx → FE surfaces the error message the way `sendMessage` already does (existing error path, untouched).

---

## 7. Testing

**ChoiceWidget** (widest surface):
- Single-select chips → confirms with 1 choice_id.
- Multi-select checkboxes → confirms with N choice_ids.
- Dropdown path (>6 options, single) → confirms 1 choice_id.
- `allow_custom: true` + typed text + no option picked → confirms with `{ choice_ids: [], custom: "…" }`.
- `allow_custom: true` + option picked + NO typed text → confirms with `{ choice_ids: ["id"], custom: undefined }`.
- `options_source: "audiences"` → widget reads from `useKeys()`, filters by workspace, renders count = expected.
- `options_source: "audiences"` + `context.filter_by.country_codes: ["US"]` + audience whose targeting geo countries = ["VN"] → audience renders disabled with red "No matching countries" reason; picking it does nothing.
- `options_source: "audiences"` + `context.filter_by.country_codes: ["US"]` + audience targeting geo countries = ["US"] → audience enabled + pickable.
- Default `default: true` option pre-selects.
- Confirm disabled when nothing selected AND no custom text.
- Chat label summary matches rules in §4.1.

**AssetPickerWidget:**
- Renders `AssetPickerField` with current `value`; Confirm disabled when empty.
- Submits `{ kind: "asset_picker", asset_codes }`.
- Label summary matches §4.2.

**NumberSuggestWidget:**
- `suggest_value` pre-fills input.
- Clicking `Use suggest` resets to `suggest_value`.
- Confirm disabled when amount ≤ 0 (input empty or negative).
- Submits `{ kind: "number_suggest", amount }`.
- Label summary is `"$<amount>/day"`.

**ClarificationWidget (dispatcher):**
- `widget: "choice"` → `<ChoiceWidget>` mounts.
- `widget: "asset_picker"` → `<AssetPickerWidget>` mounts.
- `widget: "number_suggest"` → `<NumberSuggestWidget>` mounts.
- `widget` omitted → falls through to `<ChoiceWidget>` (legacy).
- `severity: "critical"` → destructive border; `"soft"` → yellow border.
- Cancel button bubbles up to `onCancel`.

**`use-global-chat-messages`** (extends existing test):
- Submitting via new signature serializes `clarification_response: { request_id, value: { kind, … } }` in request body.
- Legacy callers still pass `choice` (removed after BE migration).

**`ChatShell` (integration):**
- Receiving clarification_request with `widget: "asset_picker"` from fake SSE stream → AssetPickerWidget appears at chat tail.
- Submit → state cleared, request body has correct value + label appears as user message.

---

## 8. Rollout

- **Single PR.** Commits in order:
  1. Add types (`ClarificationRequest` extensions, `ClarificationResponseValue` union, helper module).
  2. Build `ChoiceWidget` — replicates current `InlineClarificationCard` behavior + multi/custom extension.
  3. Build `AssetPickerWidget`.
  4. Build `NumberSuggestWidget`.
  5. Build `ClarificationWidget` dispatcher; swap callsite in `ChatThread`; update `sendClarificationResponse`; delete `InlineClarificationCard.tsx` + test.
- **No feature flag.** With BE emitting legacy shape, FE falls through to choice widget — zero regression.
- BE ships its side independently; new widget kinds light up automatically when BE emits them.

---

## 9. Non-goals / future work

- Inline widget attached to a specific message bubble (not the tail). Skipped; today's tail placement is fine.
- Multi-clarification queue. Skipped; one at a time matches BE semantics.
- Preview-pane variant of the picker. Rejected in brainstorming — chat-pane is the single input lane.
- Rich composer reopen mid-conversation. Rejected — loses review context of the receipt.
- Free-form ad-copy widget. Defer until BE adds it.
