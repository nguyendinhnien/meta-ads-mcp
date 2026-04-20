# Multi-Question Clarification Widget — Design

**Date:** 2026-04-19

**Goal:** Let BE batch independent clarifications into a single widget card so the user answers related fields (e.g. platform + structure mode) in one pass instead of 2–3 sequential agent turns. Mirrors Claude's multi-question AskUserQuestion pattern. Additive extension to the existing `ClarificationRequest` contract — zero regression for single-question flows.

---

## 1. Motivation

Current chat flow emits one `clarification_request` per agent step (platform → markets → budgets → structure → audience → creative). Each round-trip is a widget turn. Post game+market, remaining pickable fields narrow significantly and some are fully independent (platform + structure don't depend on each other). Asking them one at a time feels slower than necessary.

Batching independent questions into one card:

- Reduces turn count (6 → ~3 widget steps for a full CREATE flow)
- Groups related decisions visually (user sees the remaining surface at once)
- Matches a UX pattern users recognize from other AI tools
- Leaves cross-field dependencies (e.g. market → audience filter) sequential — no new machinery needed

---

## 2. Scope

**In scope:**
- Extend `ClarificationRequest` with optional `questions: ClarificationSubQuestion[]`. When non-empty, FE renders batch mode (N sub-sections, single Confirm).
- Extend response body with `values: [{ question_id, value }]` for batch submissions. Single-question responses keep current `value` / `choice` shape.
- Split each widget into a controlled **Body** component (input only, state-via-callback) + a **Wrapper** that keeps today's `onConfirm(label, value)` API. Wrapper = Body + Confirm button.
- New `BatchClarificationWidget` composes multiple Bodies in one card with a single Confirm.
- Dispatcher (`ClarificationWidget`) routes on `request.questions[]` presence.

**Out of scope:**
- Cross-field cascade inside one card (picking option in Q1 changing options in Q2). Cross-field stays sequential across separate turns.
- Full mini-composer after key-fields (option C from brainstorming, rejected — overlaps with existing composer).
- Per-question skip ("answer Q1 only, leave Q2 blank"). All-or-nothing.
- Dynamic reordering or collapsing questions within a batch.

---

## 3. BE coordination (memo already sent)

BE introduces `questions: ClarificationSubQuestion[]` optional field on the existing event. Agent logic decides when to batch. Typical groupings:

- After game + market resolved: `platform` + `structure_mode` (both independent, both "choice")
- After structure resolved: `audience` + `creative` (semi-independent; audience carries `filter_by.country_codes` from market)
- Standalone (sequential): `budget` — depends on platform for suggest value

BE legacy single-question emission path stays working. FE treats absence of `questions[]` as single-question mode.

---

## 4. Contract

### 4.1 Request — extended `ClarificationRequest`

```ts
export type ClarificationRequest = {
  request_id: string;
  question: string;        // batch-level intro when multi; single question otherwise
  severity: "critical" | "soft";

  // Single-question mode (existing — unchanged)
  options?: Array<{
    id: string;
    label: string;
    description?: string;
    default?: boolean;
    disabled?: boolean;
    disabled_reason?: string;
  }>;
  widget?: "choice" | "asset_picker" | "number_suggest" | null;
  options_source?: "audiences" | "countries" | "platforms" | null;
  multiple?: boolean;
  allow_custom?: boolean;
  suggest_value?: number | null;
  context?: {
    field?: string;
    filter_by?: { country_codes?: string[] };
  };

  // NEW — multi-question mode (overrides single-question fields when present)
  questions?: ClarificationSubQuestion[];
};

export type ClarificationSubQuestion = {
  question_id: string;     // unique within this batch
  question: string;        // per-sub-question label
  widget?: "choice" | "asset_picker" | "number_suggest";
  options?: ClarificationRequest["options"];
  options_source?: "audiences" | "countries" | "platforms";
  multiple?: boolean;
  allow_custom?: boolean;
  suggest_value?: number;
  context?: { field?: string; filter_by?: { country_codes?: string[] } };
  // severity inherited from parent
};
```

### 4.2 Response

```ts
type ClarificationResponseValue =
  | { kind: "choice"; choice_ids: string[]; custom?: string }
  | { kind: "asset_picker"; asset_codes: string[] }
  | { kind: "number_suggest"; amount: number }
  | { kind: "batch"; answers: Array<{ question_id: string; value: ClarificationResponseValue }> };

// Body sent via /agent/chat:
clarification_response: {
  request_id: string;

  // Single-question (existing)
  value?: ClarificationResponseValue;    // one of choice / asset_picker / number_suggest
  choice?: string;                       // legacy single-choice field

  // Multi-question (new, only when value.kind === "batch")
  values?: Array<{
    question_id: string;
    value: ClarificationResponseValue;
  }>;
}
```

The in-memory `ClarificationResponseValue` carries the `batch` kind. At serialization time in `sendClarificationResponse`, a batch value is unwrapped into the top-level `values` field (no `value` field sent). BE distinguishes by presence of `values` vs `value`.

### 4.3 Precedence

If BE emits both `questions[]` AND top-level widget fields in the same request, FE uses `questions[]` and ignores the single-question fields.

### 4.4 BE sample (platform + structure batch)

```json
{
  "type": "clarification_request",
  "request": {
    "request_id": "req_batch_9f",
    "question": "Anh/chị chốt vài thông tin cuối nhé:",
    "severity": "soft",
    "questions": [
      {
        "question_id": "q_platform",
        "question": "Platform",
        "widget": "choice",
        "options": [
          { "id": "android", "label": "Android" },
          { "id": "ios", "label": "iOS" },
          { "id": "both", "label": "Cả hai" }
        ]
      },
      {
        "question_id": "q_structure",
        "question": "Cấu trúc campaign",
        "widget": "choice",
        "options": [
          { "id": "A", "label": "A — Single campaign", "description": "1 campaign · N ads" },
          { "id": "B", "label": "B — Split by Ad Group", "description": "N adsets · 1 ad / adset" }
        ]
      }
    ]
  }
}
```

Response after user picks both:
```json
{
  "clarification_response": {
    "request_id": "req_batch_9f",
    "values": [
      { "question_id": "q_platform", "value": { "kind": "choice", "choice_ids": ["android"] } },
      { "question_id": "q_structure", "value": { "kind": "choice", "choice_ids": ["B"] } }
    ]
  }
}
```

### 4.5 Backcompat

BE ships nothing → FE continues single-question flow exactly as today. FE can land this change first.

---

## 5. Component architecture

### 5.1 File layout

```
src/features/global-chat/preview/shared/widgets/
├── clarification-value.ts             (+ batch summary helper)
├── clarification-value.test.ts        (+ batch helper tests)
├── ChoiceWidgetBody.tsx               NEW — input surface only (chips/cards/dropdown/multi/custom)
├── ChoiceWidgetBody.test.tsx
├── ChoiceWidget.tsx                   = ChoiceWidgetBody + own Confirm (external API unchanged)
├── ChoiceWidget.test.tsx              (existing — continues to pass)
├── AssetPickerWidgetBody.tsx          NEW — AssetPickerField + selection state only
├── AssetPickerWidgetBody.test.tsx
├── AssetPickerWidget.tsx              = AssetPickerWidgetBody + own Confirm
├── AssetPickerWidget.test.tsx         (existing)
├── NumberSuggestWidgetBody.tsx        NEW — input + suggest chip only
├── NumberSuggestWidgetBody.test.tsx
├── NumberSuggestWidget.tsx            = NumberSuggestWidgetBody + own Confirm
├── NumberSuggestWidget.test.tsx       (existing)
├── BatchClarificationWidget.tsx       NEW — N sub-sections + single Confirm
├── BatchClarificationWidget.test.tsx
└── ClarificationWidget.tsx            dispatcher — routes on questions[] presence
```

### 5.2 Body contract (shared)

```ts
interface BodyProps {
  request: ClarificationRequest | ClarificationSubQuestion;
  onChange: (
    value: ClarificationResponseValue | null,  // null = not ready
    label: string,
  ) => void;
}
```

Each Body:
- Owns its local input state (the three widgets already do)
- Computes `ready` + `value` + `label` from state
- Calls `onChange(value, label)` on every state change; passes `null` when not ready

### 5.3 Wrapper pattern (preserves current API)

```tsx
function ChoiceWidget({ request, onConfirm }: { request; onConfirm: (label, value) => void }) {
  const [pending, setPending] = useState<{ value; label } | null>(null);
  return (
    <div className="space-y-3">
      <ChoiceWidgetBody
        request={request}
        onChange={(value, label) => setPending(value ? { value, label } : null)}
      />
      <div className="flex justify-end">
        <Button
          disabled={!pending}
          onClick={() => pending && onConfirm(pending.label, pending.value)}
          className="min-w-[120px]"
        >
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
```

`AssetPickerWidget` and `NumberSuggestWidget` follow the same pattern. External `onConfirm(label, value)` signature unchanged, so existing `ClarificationWidget.test.tsx` stubs + tests continue to pass.

### 5.4 `BatchClarificationWidget`

```tsx
function BatchClarificationWidget({ request, onConfirm }) {
  const questions = request.questions!;
  const [answers, setAnswers] = useState<Map<string, { value; label }>>(new Map());

  const update = (qid: string, value, label) =>
    setAnswers((prev) => {
      const next = new Map(prev);
      if (value) next.set(qid, { value, label });
      else next.delete(qid);
      return next;
    });

  const allReady = questions.every((q) => answers.has(q.question_id));

  const handleConfirm = () => {
    const answersArr = questions.map((q) => ({
      question_id: q.question_id,
      value: answers.get(q.question_id)!.value,
    }));
    const label = questions
      .map((q) => `${q.question}: ${answers.get(q.question_id)!.label}`)
      .join(" · ");
    onConfirm(label, { kind: "batch", answers: answersArr });
  };

  return (
    <div className="space-y-5">
      {questions.map((q) => {
        const onChange = (v, l) => update(q.question_id, v, l);
        return (
          <section key={q.question_id} className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">{q.question}</div>
            {q.widget === "asset_picker" ? (
              <AssetPickerWidgetBody request={q} onChange={onChange} />
            ) : q.widget === "number_suggest" ? (
              <NumberSuggestWidgetBody request={q} onChange={onChange} />
            ) : (
              <ChoiceWidgetBody request={q} onChange={onChange} />
            )}
          </section>
        );
      })}
      <div className="flex justify-end">
        <Button disabled={!allReady} onClick={handleConfirm} className="min-w-[120px]">
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
```

### 5.5 Dispatcher update

```tsx
function ClarificationWidget({ request, onSubmit, onCancel }) {
  const isBatch = Array.isArray(request.questions) && request.questions.length > 0;
  const isCritical = request.severity === "critical";
  const handleConfirm = (label, value) => onSubmit(request.request_id, label, value);

  return (
    <div className={cn(
      "rounded-lg border bg-background shadow-sm p-4 space-y-4",
      isCritical ? "border-primary/30" : "border-border/60",
    )}>
      <div className="text-base font-medium leading-relaxed">{request.question}</div>
      {isBatch ? (
        <BatchClarificationWidget request={request} onConfirm={handleConfirm} />
      ) : request.widget === "asset_picker" ? (
        <AssetPickerWidget request={request} onConfirm={handleConfirm} />
      ) : request.widget === "number_suggest" ? (
        <NumberSuggestWidget request={request} onConfirm={handleConfirm} />
      ) : (
        <ChoiceWidget request={request} onConfirm={handleConfirm} />
      )}
      {!isCritical ? (
        <div className="flex justify-end pt-1">
          <Button size="sm" variant="ghost" onClick={onCancel} className="text-xs text-muted-foreground hover:text-foreground">
            Bỏ qua
          </Button>
        </div>
      ) : null}
    </div>
  );
}
```

The 🤔 emoji is dropped from the question header per user feedback.

### 5.6 `summaryLabel` extension

```ts
// clarification-value.ts
case "batch": {
  // For the batch kind, sub-label composition is done by BatchClarificationWidget
  // (it has the per-question context). summaryLabel is a fallback here.
  return value.answers.map((a) => summaryLabel(a.value)).join(" · ");
}
```

The batch widget itself composes the richer "Q1: A · Q2: B" label by combining question text + sub-summary; that's what reaches the chat thread.

### 5.7 `sendClarificationResponse` serialization

```ts
const sendClarificationResponse = useCallback(
  (requestId, label, value) =>
    sendMessage(label, {
      clarificationResponse:
        value.kind === "batch"
          ? { request_id: requestId, values: value.answers }
          : {
              request_id: requestId,
              value,
              ...(value.kind === "choice" && value.choice_ids.length === 1
                ? { choice: value.choice_ids[0] }
                : {}),
            },
    }),
  [sendMessage],
);
```

Batch payload → only `values` on the wire. Single-question → `value` (+ legacy `choice`).

---

## 6. Data flow

```
BE stream → clarification_request { request.questions = [q1, q2] }
  └── useGlobalChatMessages.setClarificationRequest(req)
        └── ChatShell → ChatThread → ClarificationWidget
              └── isBatch === true
                    └── BatchClarificationWidget
                          ├── ChoiceWidgetBody (q1) — onChange updates answers[q1]
                          ├── ChoiceWidgetBody (q2) — onChange updates answers[q2]
                          └── Single Confirm (disabled until allReady)

User clicks Confirm
  └── handleConfirm produces label "Platform: Android · Structure: B ..." and value { kind: "batch", answers: [...] }
        └── onSubmit(request_id, label, value)
              └── sendClarificationResponse serializes to { request_id, values: [...] }
                    └── POST /agent/chat → BE resumes with both answers
```

---

## 7. Error handling & fallbacks

- Empty `questions[]` → dispatcher treats as single-question mode (guard).
- A sub-question with unknown `widget` → falls through to `ChoiceWidgetBody` (same as single-question dispatcher).
- Sub-widget returns `null` on `onChange` → batch Confirm remains disabled; widget renders an error-free "please pick" state (the widget itself handles the "not ready" visual).
- User hits browser back mid-batch → `clarificationRequest` state persists in context (existing behavior). Partial answers in `answers` Map are lost across navigation (local widget state).
- BE sends inconsistent `question_id` across renders → React key mismatch would remount widgets; answers reset. Treat as recoverable UI bug, not a correctness concern.

---

## 8. Testing

**New test files:**

- `ChoiceWidgetBody.test.tsx` — all existing variants (chips, cards, dropdown, multi, custom, options_source, filter_by, disabled options). Controlled via `onChange` callback: mount with a parent harness that captures the latest `{value, label}` and asserts against it.
- `AssetPickerWidgetBody.test.tsx` — picks assets, asserts `onChange` emits `{kind:"asset_picker",asset_codes}` and `null` on empty.
- `NumberSuggestWidgetBody.test.tsx` — pre-fill, suggest chip, amount validation, emits `null` when ≤ 0.
- `BatchClarificationWidget.test.tsx`:
  - Renders one section per sub-question.
  - Confirm disabled until ALL sub-widgets return non-null values.
  - Confirm submits `{ kind: "batch", answers: [{question_id, value}, ...] }`.
  - Label format: `"Q1: A · Q2: B"`.
  - Mix of widget kinds in one batch (choice + asset_picker) routes each sub-question to the correct body.
  - Removing/changing an answer back to null disables Confirm.

**Extended tests:**

- `ClarificationWidget.test.tsx`: routes to `BatchClarificationWidget` when `request.questions.length > 0`; dispatcher tests that exist today stay green.
- `use-global-chat-messages.ts` test (if extended): batch response serializes `values: [...]` only, no `value` field.

**Unchanged tests:** all existing `ChoiceWidget`, `AssetPickerWidget`, `NumberSuggestWidget` tests continue to pass because wrapper external API is preserved.

---

## 9. Rollout

- **Single PR. Commit plan:**
  1. Extract `ChoiceWidgetBody` + its test. Update `ChoiceWidget` to compose it. Run suite.
  2. Same for `AssetPickerWidgetBody` + `NumberSuggestWidgetBody`.
  3. Add `ClarificationResponseValue` batch kind + extend request type (`questions`, `ClarificationSubQuestion`).
  4. Add `BatchClarificationWidget` + test.
  5. Update dispatcher (`ClarificationWidget`) routing + update `sendClarificationResponse` serialization. Drop the 🤔 emoji from the question header.
  6. Update `summaryLabel` for batch kind.
- **No feature flag.** BE emits `questions[]` → batch renders; otherwise single-question path unchanged. Zero regression.
- **Parallel with BE:** FE can land without BE change and single-question flow continues working. Batch rendering lights up when BE emits `questions[]`.

---

## 10. Non-goals / follow-ups

- Multi-question queue (multiple pending batches stacked). One pending clarification at a time.
- Per-sub-question Cancel. Shell-level Cancel dismisses the whole batch (current behavior).
- Deferred / partial batch submission. All sub-answers required before Confirm enables.
- Live cross-filtering inside batch (picking market in Q1 narrowing audiences in Q2). Cross-field dependencies stay across separate agent turns.
- BE-supplied batch-level summary text override. FE composes from sub-labels; can be added later if BE needs control.
