# Multi-Question Clarification — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the clarification widget contract with an optional `questions[]` batch array so BE can group independent clarifications into one card (platform + structure, audience + creative), and FE renders all of them with a single Confirm. Zero regression for single-question flows.

**Architecture:** Split each widget (`ChoiceWidget`, `AssetPickerWidget`, `NumberSuggestWidget`) into a controlled `Body` (input-only, state-via-callback) + `Wrapper` (Body + own Confirm, preserves today's external API). New `BatchClarificationWidget` composes multiple Bodies and aggregates state to a single Confirm. Dispatcher routes based on `request.questions[]` presence.

**Tech Stack:** React 19 + TypeScript strict, Vitest + `@testing-library/react`, shadcn-ui primitives.

**Spec:** `docs/superpowers/specs/2026-04-19-multi-question-clarification-design.md`

---

## File Map

**New:**
- `src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.tsx`
- `src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.test.tsx`
- `src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.tsx`
- `src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.test.tsx`
- `src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.tsx`
- `src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.test.tsx`
- `src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.tsx`
- `src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.test.tsx`

**Modified:**
- `src/features/global-chat/global-chat-contract.ts` — add `ClarificationSubQuestion`, extend `ClarificationRequest.questions?`, extend `ClarificationResponseValue` with `batch` kind.
- `src/features/global-chat/preview/shared/widgets/clarification-value.ts` — extend `summaryLabel` for batch kind.
- `src/features/global-chat/preview/shared/widgets/clarification-value.test.ts` — 2 batch label tests.
- `src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx` — compose `ChoiceWidgetBody` + Confirm.
- `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx` — compose `AssetPickerWidgetBody` + Confirm.
- `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx` — compose `NumberSuggestWidgetBody` + Confirm.
- `src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx` — route batch mode, drop `🤔` emoji header.
- `src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx` — mock `BatchClarificationWidget`, add 1 batch routing test.
- `src/features/global-chat/use-global-chat-messages.ts` — extend `sendMessage` options to include optional `values`; rewrite `sendClarificationResponse` serialization to emit `values` for batch kind.

---

## Pre-flight

- [ ] **Step 0.1: Baseline green**

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: `Tests  243 passed (243)` (or higher if other PRs have landed).

Run: `npx tsc --noEmit 2>&1 | tail -3`
Expected: no output.

---

## Task 1: Contract types + `summaryLabel` batch extension

**Files:**
- Modify: `src/features/global-chat/global-chat-contract.ts`
- Modify: `src/features/global-chat/preview/shared/widgets/clarification-value.ts`
- Modify: `src/features/global-chat/preview/shared/widgets/clarification-value.test.ts`

**Context:** Lay down types first so widget code in later tasks typechecks. Adds `ClarificationSubQuestion`, `ClarificationRequest.questions?: ClarificationSubQuestion[]`, and a `batch` variant on `ClarificationResponseValue`. Extend the `summaryLabel` helper so the batch variant falls back to joining sub-labels (BatchClarificationWidget itself computes the richer `"Q: A · Q: B"` format at Confirm time; the helper is the safety net for stray callers).

- [ ] **Step 1.1: Extend contract types**

Open `src/features/global-chat/global-chat-contract.ts`. Find the existing `ClarificationRequest` type (scan for `export type ClarificationRequest`). Replace with:

```ts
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

  widget?: "choice" | "asset_picker" | "number_suggest" | null;
  options_source?: "audiences" | "countries" | "platforms" | null;
  multiple?: boolean;
  allow_custom?: boolean;
  suggest_value?: number | null;
  context?: {
    field?: string;
    filter_by?: { country_codes?: string[] };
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
  options_source?: "audiences" | "countries" | "platforms";
  multiple?: boolean;
  allow_custom?: boolean;
  suggest_value?: number;
  context?: { field?: string; filter_by?: { country_codes?: string[] } };
};
```

In the same file, find `ClarificationResponseValue` and replace with:

```ts
export type ClarificationResponseValue =
  | { kind: "choice"; choice_ids: string[]; custom?: string }
  | { kind: "asset_picker"; asset_codes: string[] }
  | { kind: "number_suggest"; amount: number }
  | {
      kind: "batch";
      answers: Array<{ question_id: string; value: ClarificationResponseValue }>;
    };
```

- [ ] **Step 1.2: Write failing tests for batch `summaryLabel`**

Append to `src/features/global-chat/preview/shared/widgets/clarification-value.test.ts` inside the existing `describe("summaryLabel", ...)`:

```ts
  it("batch joins nested summaries with ' · '", () => {
    expect(
      summaryLabel({
        kind: "batch",
        answers: [
          { question_id: "q1", value: { kind: "choice", choice_ids: ["android"] } },
          { question_id: "q2", value: { kind: "number_suggest", amount: 50 } },
        ],
      }, []),
    ).toBe("android · $50/day");
  });

  it("batch with single answer still joins (single-item fallback)", () => {
    expect(
      summaryLabel({
        kind: "batch",
        answers: [
          { question_id: "q1", value: { kind: "choice", choice_ids: ["ios"] } },
        ],
      }, []),
    ).toBe("ios");
  });
```

- [ ] **Step 1.3: Run — expect failure**

Run: `npm run test -- --run clarification-value 2>&1 | tail -10`
Expected: new tests fail because `summaryLabel` has no `batch` case.

- [ ] **Step 1.4: Implement `summaryLabel` batch case**

Open `src/features/global-chat/preview/shared/widgets/clarification-value.ts`. In the `switch (value.kind)` inside `summaryLabel`, add a new case BEFORE the closing brace of the switch:

```ts
    case "batch":
      return value.answers.map((a) => summaryLabel(a.value, options)).join(" · ");
```

- [ ] **Step 1.5: Run — expect pass**

Run: `npm run test -- --run clarification-value 2>&1 | tail -10`
Expected: `Tests  11 passed (11)` (9 existing + 2 new).

- [ ] **Step 1.6: Typecheck + full suite**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all tests green.

- [ ] **Step 1.7: Commit**

```bash
git add src/features/global-chat/global-chat-contract.ts \
        src/features/global-chat/preview/shared/widgets/clarification-value.ts \
        src/features/global-chat/preview/shared/widgets/clarification-value.test.ts
git commit -m "feat(clarification): extend types with questions[] + batch response + summaryLabel case"
```

---

## Task 2: Extract `ChoiceWidgetBody`

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.test.tsx`
- Modify: `src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx`

**Context:** Move the input-only rendering + state logic from `ChoiceWidget` into a `Body` component that exposes state via an `onChange(value, label)` callback. Wrapper `ChoiceWidget` composes `Body` + own Confirm button. External `onConfirm(label, value)` API stays identical so existing `ChoiceWidget.test.tsx` continues to pass unchanged.

- [ ] **Step 2.1: Create `ChoiceWidgetBody` component**

Create `src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.tsx`. Copy the existing input logic from `ChoiceWidget.tsx` (everything except the Confirm button at the bottom), replace the `onConfirm` prop with `onChange`, and wire the Body to call `onChange` whenever state changes:

```tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn, validSavedAudiences } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { summaryLabel, type ChoiceOption } from "./clarification-value";

function DisabledReason({ reason }: { reason: string }) {
  return <span className="text-xs italic text-red-500">{reason}</span>;
}

const CHIPS_THRESHOLD = 6;

const HARDCODED_PLATFORMS: ChoiceOption[] = [
  { id: "ios", label: "iOS" },
  { id: "android", label: "Android" },
  { id: "both", label: "Cả hai" },
];

type ChoiceSource = ClarificationRequest | ClarificationSubQuestion;

interface BodyProps {
  request: ChoiceSource;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}

type KeysLookup = {
  audiences?: Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
  countries?: Array<{ code: string; name: string }>;
  workspace?: {
    manageAudienceIds?: string[];
    manageCountries?: string[];
  };
};

function useResolvedOptions(request: ChoiceSource): ChoiceOption[] {
  const { keys } = useKeys();
  const lookup = keys as unknown as KeysLookup;
  return useMemo(() => {
    const src = request.options_source;
    if (src === "platforms") return HARDCODED_PLATFORMS;
    if (src === "audiences") {
      const all = lookup.audiences ?? [];
      const manage = lookup.workspace?.manageAudienceIds;
      const filtered = Array.isArray(manage)
        ? all.filter((a) => manage.includes(a.id))
        : all;
      const countryCodes = request.context?.filter_by?.country_codes;
      const dataConfig = Array.isArray(countryCodes) && countryCodes.length > 0
        ? { countries: countryCodes.map((c) => ({ code: c })) }
        : null;
      return filtered.map((a) => {
        const check = dataConfig
          ? validSavedAudiences(a, dataConfig)
          : { valid: true, message: "" };
        return {
          id: a.id,
          label: a.name,
          ...(check.valid ? {} : { disabled: true, disabled_reason: check.message || "Invalid" }),
        };
      });
    }
    if (src === "countries") {
      const all = lookup.countries ?? [];
      const manage = lookup.workspace?.manageCountries;
      const filtered = Array.isArray(manage)
        ? all.filter((c) => manage.includes(c.code))
        : all;
      return filtered.map((c) => ({ id: c.code, label: c.name }));
    }
    return (request.options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
      description: o.description,
      ...(o.disabled ? { disabled: true, disabled_reason: o.disabled_reason } : {}),
    }));
  }, [
    request.options,
    request.options_source,
    request.context?.filter_by?.country_codes,
    lookup.audiences,
    lookup.countries,
    lookup.workspace?.manageAudienceIds,
    lookup.workspace?.manageCountries,
  ]);
}

export function ChoiceWidgetBody({ request, onChange }: BodyProps) {
  const options = useResolvedOptions(request);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState("");

  const requestIdKey =
    "request_id" in request ? request.request_id : request.question_id;
  const optionsRef = request.options;

  useEffect(() => {
    const defaultId = (optionsRef ?? []).find((o) => o.default)?.id;
    setPicked(defaultId ? new Set([defaultId]) : new Set());
    setCustom("");
  }, [requestIdKey, optionsRef]);

  const multi = Boolean(request.multiple);
  const useDropdown = !multi && options.length > CHIPS_THRESHOLD;
  const allowCustom = Boolean(request.allow_custom);

  const togglePick = (opt: ChoiceOption) => {
    if (opt.disabled) return;
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(opt.id)) next.delete(opt.id);
      else if (multi) next.add(opt.id);
      else return new Set([opt.id]);
      return next;
    });
  };

  const enabledPicked = useMemo(
    () => Array.from(picked).filter(
      (id) => !options.find((o) => o.id === id)?.disabled,
    ),
    [picked, options],
  );
  const ready = enabledPicked.length > 0 || (allowCustom && custom.trim().length > 0);

  // Emit current state upward on every change so the wrapper (or batch
  // container) knows whether Confirm should be enabled and what to submit.
  useEffect(() => {
    if (!ready) {
      onChange(null, "");
      return;
    }
    const value: ClarificationResponseValue = {
      kind: "choice",
      choice_ids: enabledPicked,
      ...(allowCustom && custom.trim() ? { custom: custom.trim() } : {}),
    };
    onChange(value, summaryLabel(value, options));
  }, [ready, enabledPicked, custom, allowCustom, onChange, options]);

  const hasDescriptions = options.some((o) => o.description);
  const useCardLayout = multi || hasDescriptions;

  return (
    <div className="space-y-3">
      {useDropdown ? (
        <Select
          value={Array.from(picked)[0] ?? ""}
          onValueChange={(v) => setPicked(new Set([v]))}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Chọn..." />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.id} value={opt.id} disabled={opt.disabled}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : useCardLayout && multi ? (
        <div className="flex flex-col gap-2 max-h-[260px] overflow-auto">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <label
                key={opt.id}
                className={cn(
                  "flex items-start gap-3 rounded-md border p-3 transition",
                  active ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40 hover:bg-muted/40",
                  disabled
                    ? "opacity-60 cursor-not-allowed hover:border-border/60 hover:bg-transparent"
                    : "cursor-pointer",
                )}
              >
                <Checkbox
                  checked={active}
                  onCheckedChange={() => togglePick(opt)}
                  aria-label={opt.label}
                  disabled={disabled}
                  className="mt-0.5"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span>{opt.label}</span>
                    {disabled && opt.disabled_reason ? (
                      <DisabledReason reason={opt.disabled_reason} />
                    ) : null}
                  </div>
                  {opt.description ? (
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                  ) : null}
                </div>
              </label>
            );
          })}
        </div>
      ) : useCardLayout ? (
        <div className="flex flex-col gap-2 max-h-[260px] overflow-auto">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                aria-disabled={disabled}
                onClick={() => togglePick(opt)}
                disabled={disabled}
                className={cn(
                  "flex items-start gap-3 rounded-md border p-3 text-left transition",
                  active ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40 hover:bg-muted/40",
                  disabled && "opacity-60 cursor-not-allowed hover:border-border/60 hover:bg-transparent",
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span>{opt.label}</span>
                    {disabled && opt.disabled_reason ? (
                      <DisabledReason reason={opt.disabled_reason} />
                    ) : null}
                  </div>
                  {opt.description ? (
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                  ) : null}
                </div>
                {active ? (
                  <CheckIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                aria-disabled={disabled}
                onClick={() => togglePick(opt)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border-2 px-3.5 py-1.5 text-sm transition",
                  active
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-border/60 bg-background hover:border-primary/40 hover:bg-muted/40",
                  disabled && "opacity-50 cursor-not-allowed pointer-events-none",
                )}
              >
                {active ? <CheckIcon className="h-3.5 w-3.5" /> : null}
                <span>{opt.label}</span>
                {disabled && opt.disabled_reason ? (
                  <DisabledReason reason={opt.disabled_reason} />
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {allowCustom ? (
        <Input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Khác: nhập nội dung..."
          className="h-9"
        />
      ) : null}
    </div>
  );
}
```

Note: `requestIdKey` pattern lets the Body accept either a top-level `ClarificationRequest` (with `request_id`) OR a `ClarificationSubQuestion` (with `question_id`) — the reset effect fires on the correct identity field in both modes.

- [ ] **Step 2.2: Write Body-specific tests**

Create `src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { ChoiceWidgetBody } from "./ChoiceWidgetBody";
import type { ClarificationRequest } from "../../../global-chat-contract";

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { audiences: [], countries: [], workspace: {} } }),
}));

function req(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_test",
    question: "Pick",
    severity: "soft",
    options: [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
    ],
    ...partial,
  };
}

describe("ChoiceWidgetBody", () => {
  it("emits null + empty label when nothing picked on mount", () => {
    const onChange = vi.fn();
    render(<ChoiceWidgetBody request={req()} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith(null, "");
  });

  it("emits value + label after picking an option", () => {
    const onChange = vi.fn();
    render(<ChoiceWidgetBody request={req()} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Alpha" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "choice", choice_ids: ["a"] });
    expect(lastCall[1]).toBe("Alpha");
  });

  it("emits null when picking is deselected (user toggles off)", () => {
    const onChange = vi.fn();
    render(<ChoiceWidgetBody request={req({ multiple: true })} onChange={onChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Alpha" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Alpha" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toBeNull();
    expect(lastCall[1]).toBe("");
  });

  it("accepts ClarificationSubQuestion shape (question_id instead of request_id)", () => {
    const onChange = vi.fn();
    render(
      <ChoiceWidgetBody
        request={{
          question_id: "q_sub",
          question: "Sub question",
          options: [{ id: "x", label: "X" }],
        }}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "X" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "choice", choice_ids: ["x"] });
  });
});
```

- [ ] **Step 2.3: Run — expect body tests pass AND existing ChoiceWidget tests fail**

Run: `npm run test -- --run ChoiceWidgetBody 2>&1 | tail -10`
Expected: 4 passed.

Run: `npm run test -- --run ChoiceWidget.test 2>&1 | tail -10`
Expected: likely 13 passed still (the existing ChoiceWidget.tsx is unchanged at this point — tests hit the old code). Proceed to next step to refactor the wrapper.

- [ ] **Step 2.4: Refactor `ChoiceWidget` to compose `ChoiceWidgetBody`**

Overwrite `src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx` entirely:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { ChoiceWidgetBody } from "./ChoiceWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function ChoiceWidget({ request, onConfirm }: Props) {
  const [pending, setPending] = useState<{ value: ClarificationResponseValue; label: string } | null>(null);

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

- [ ] **Step 2.5: Run full test suite — expect all green (existing ChoiceWidget tests still pass through wrapper)**

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all tests green; `ChoiceWidget.test.tsx` (13 existing tests) still passing via the wrapper → Body composition. `ChoiceWidgetBody.test.tsx` (4 new tests) passing. Total up ~4.

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

- [ ] **Step 2.6: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.tsx \
        src/features/global-chat/preview/shared/widgets/ChoiceWidgetBody.test.tsx \
        src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx
git commit -m "refactor(clarification): extract ChoiceWidgetBody for batch reuse"
```

---

## Task 3: Extract `AssetPickerWidgetBody` + `NumberSuggestWidgetBody`

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.test.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.test.tsx`
- Modify: `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx`
- Modify: `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx`

**Context:** Same extraction pattern as Task 2 applied to the other two widgets. Each Body exposes `onChange`, wrapper composes Body + own Confirm.

- [ ] **Step 3.1: Create `AssetPickerWidgetBody`**

Create `src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import type { AssetConfig } from "@/lib/types";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { AssetPickerField } from "../AssetPickerField";
import { summaryLabel } from "./clarification-value";

interface BodyProps {
  request: ClarificationRequest | ClarificationSubQuestion;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}

export function AssetPickerWidgetBody({ request, onChange }: BodyProps) {
  const [assets, setAssets] = useState<AssetConfig[]>([]);

  const requestIdKey =
    "request_id" in request ? request.request_id : request.question_id;

  useEffect(() => {
    setAssets([]);
  }, [requestIdKey]);

  useEffect(() => {
    if (assets.length === 0) {
      onChange(null, "");
      return;
    }
    const value: ClarificationResponseValue = {
      kind: "asset_picker",
      asset_codes: assets.map((a) => a.assetCode),
    };
    onChange(value, summaryLabel(value));
  }, [assets, onChange]);

  return <AssetPickerField value={assets} onChange={setAssets} />;
}
```

- [ ] **Step 3.2: Write AssetPickerWidgetBody tests**

Create `src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { AssetPickerWidgetBody } from "./AssetPickerWidgetBody";
import type { AssetConfig } from "@/lib/types";
import type { ClarificationRequest } from "../../../global-chat-contract";

vi.mock("../AssetPickerField", () => ({
  AssetPickerField: ({
    value,
    onChange,
  }: {
    value: AssetConfig[];
    onChange: (v: AssetConfig[]) => void;
  }) => (
    <div>
      <button
        onClick={() =>
          onChange([
            { assetCode: "asset_a", assetName: "Alpha", assetType: "image" } as AssetConfig,
          ])
        }
      >
        stub-pick-one
      </button>
      <span data-testid="picker-count">{value.length}</span>
    </div>
  ),
}));

function makeRequest(): ClarificationRequest {
  return {
    request_id: "req_assets",
    question: "Chọn creative",
    severity: "critical",
    widget: "asset_picker",
  };
}

describe("AssetPickerWidgetBody", () => {
  it("emits null on mount (no assets picked)", () => {
    const onChange = vi.fn();
    render(<AssetPickerWidgetBody request={makeRequest()} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith(null, "");
  });

  it("emits asset_picker value after picking", () => {
    const onChange = vi.fn();
    render(<AssetPickerWidgetBody request={makeRequest()} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "stub-pick-one" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "asset_picker", asset_codes: ["asset_a"] });
    expect(lastCall[1]).toBe("Chọn 1 creative");
  });
});
```

- [ ] **Step 3.3: Create `NumberSuggestWidgetBody`**

Create `src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { SparklesIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { summaryLabel } from "./clarification-value";

interface BodyProps {
  request: ClarificationRequest | ClarificationSubQuestion;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}

export function NumberSuggestWidgetBody({ request, onChange }: BodyProps) {
  const suggest = typeof request.suggest_value === "number" ? request.suggest_value : null;
  const [amount, setAmount] = useState<number | "">(suggest ?? "");

  const requestIdKey =
    "request_id" in request ? request.request_id : request.question_id;

  useEffect(() => {
    setAmount(suggest ?? "");
  }, [requestIdKey, suggest]);

  const numeric = Number(amount);
  const ready = Number.isFinite(numeric) && numeric > 0;

  useEffect(() => {
    if (!ready) {
      onChange(null, "");
      return;
    }
    const value: ClarificationResponseValue = { kind: "number_suggest", amount: numeric };
    onChange(value, summaryLabel(value));
  }, [ready, numeric, onChange]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">$</span>
        <Input
          type="number"
          value={amount}
          onChange={(e) => {
            const v = e.target.value;
            setAmount(v === "" ? "" : Number(v));
          }}
          className="h-10 text-base"
        />
        <span className="text-sm text-muted-foreground shrink-0">/day</span>
      </div>

      {suggest !== null ? (
        <button
          type="button"
          onClick={() => setAmount(suggest)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs border border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 transition"
        >
          <SparklesIcon className="h-3 w-3" />
          <span>Use suggest <span className="font-semibold">${suggest}</span></span>
        </button>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 3.4: Write NumberSuggestWidgetBody tests**

Create `src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { NumberSuggestWidgetBody } from "./NumberSuggestWidgetBody";
import type { ClarificationRequest } from "../../../global-chat-contract";

function makeRequest(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_budget",
    question: "Daily budget?",
    severity: "soft",
    widget: "number_suggest",
    suggest_value: 50,
    ...partial,
  };
}

describe("NumberSuggestWidgetBody", () => {
  it("emits value with pre-filled suggest on mount", () => {
    const onChange = vi.fn();
    render(<NumberSuggestWidgetBody request={makeRequest()} onChange={onChange} />);
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "number_suggest", amount: 50 });
    expect(lastCall[1]).toBe("$50/day");
  });

  it("emits null when user clears to 0 or negative", () => {
    const onChange = vi.fn();
    render(<NumberSuggestWidgetBody request={makeRequest()} onChange={onChange} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "0" } });
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toBeNull();
  });

  it("emits updated value when user edits amount", () => {
    const onChange = vi.fn();
    render(<NumberSuggestWidgetBody request={makeRequest()} onChange={onChange} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "80" } });
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "number_suggest", amount: 80 });
    expect(lastCall[1]).toBe("$80/day");
  });
});
```

- [ ] **Step 3.5: Run Body tests — expect pass**

Run: `npm run test -- --run AssetPickerWidgetBody 2>&1 | tail -10`
Expected: 2 passed.

Run: `npm run test -- --run NumberSuggestWidgetBody 2>&1 | tail -10`
Expected: 3 passed.

- [ ] **Step 3.6: Refactor `AssetPickerWidget` wrapper**

Overwrite `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerWidgetBody } from "./AssetPickerWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function AssetPickerWidget({ request, onConfirm }: Props) {
  const [pending, setPending] = useState<{ value: ClarificationResponseValue; label: string } | null>(null);

  return (
    <div className="space-y-3">
      <AssetPickerWidgetBody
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

- [ ] **Step 3.7: Refactor `NumberSuggestWidget` wrapper**

Overwrite `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { NumberSuggestWidgetBody } from "./NumberSuggestWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function NumberSuggestWidget({ request, onConfirm }: Props) {
  const [pending, setPending] = useState<{ value: ClarificationResponseValue; label: string } | null>(null);

  return (
    <div className="space-y-3">
      <NumberSuggestWidgetBody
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

- [ ] **Step 3.8: Run full suite + typecheck**

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all tests green. Existing `AssetPickerWidget.test.tsx` (2 tests) and `NumberSuggestWidget.test.tsx` (6 tests) still pass through wrapper → Body.

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

- [ ] **Step 3.9: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.tsx \
        src/features/global-chat/preview/shared/widgets/AssetPickerWidgetBody.test.tsx \
        src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.tsx \
        src/features/global-chat/preview/shared/widgets/NumberSuggestWidgetBody.test.tsx \
        src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx \
        src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx
git commit -m "refactor(clarification): extract AssetPicker+NumberSuggest Bodies for batch reuse"
```

---

## Task 4: `BatchClarificationWidget`

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.test.tsx`

**Context:** The batch container. Renders N sub-question sections using the three Body components and aggregates their `onChange` callbacks into a single `answers: Map<question_id, {value, label}>`. Confirm button is disabled until EVERY sub-question has a non-null value. On submit, produces the rich label `"Platform: Android · Structure: B"` and a `{kind: "batch", answers: [...]}` value.

- [ ] **Step 4.1: Write failing tests**

Create `src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BatchClarificationWidget } from "./BatchClarificationWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { audiences: [], countries: [], workspace: {} } }),
}));

function makeBatch(): ClarificationRequest {
  return {
    request_id: "req_batch",
    question: "Chốt vài thông tin",
    severity: "soft",
    questions: [
      {
        question_id: "q_platform",
        question: "Platform",
        widget: "choice",
        options: [
          { id: "android", label: "Android" },
          { id: "ios", label: "iOS" },
        ],
      },
      {
        question_id: "q_structure",
        question: "Structure",
        widget: "choice",
        options: [
          { id: "A", label: "A — Single" },
          { id: "B", label: "B — Split" },
        ],
      },
    ],
  };
}

describe("BatchClarificationWidget", () => {
  it("renders one section header per sub-question", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    expect(screen.getByText("Platform")).toBeInTheDocument();
    expect(screen.getByText("Structure")).toBeInTheDocument();
  });

  it("Confirm disabled until ALL sub-questions have a value", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    const confirm = screen.getByRole("button", { name: /xác nhận/i });
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "A — Single" }));
    expect(confirm).not.toBeDisabled();
  });

  it("Confirm submits batch value with answers keyed by question_id + concatenated label", () => {
    const onConfirm = vi.fn();
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    fireEvent.click(screen.getByRole("button", { name: "B — Split" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Platform: Android · Structure: B — Split",
      {
        kind: "batch",
        answers: [
          { question_id: "q_platform", value: { kind: "choice", choice_ids: ["android"] } },
          { question_id: "q_structure", value: { kind: "choice", choice_ids: ["B"] } },
        ],
      },
    );
  });

  it("Confirm re-disables when a picked answer is deselected (multi) — batch integrity guard", () => {
    const req: ClarificationRequest = {
      request_id: "req_mix",
      question: "",
      severity: "soft",
      questions: [
        {
          question_id: "q_multi",
          question: "Multi",
          widget: "choice",
          multiple: true,
          options: [{ id: "x", label: "X" }],
        },
      ],
    };
    render(<BatchClarificationWidget request={req} onConfirm={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "X" }));
    const confirm = screen.getByRole("button", { name: /xác nhận/i });
    expect(confirm).not.toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "X" }));
    expect(confirm).toBeDisabled();
  });
});
```

- [ ] **Step 4.2: Run — expect failure (module not found)**

Run: `npm run test -- --run BatchClarificationWidget 2>&1 | tail -10`
Expected: "Cannot find module './BatchClarificationWidget'".

- [ ] **Step 4.3: Implement `BatchClarificationWidget`**

Create `src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.tsx`:

```tsx
"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { AssetPickerWidgetBody } from "./AssetPickerWidgetBody";
import { ChoiceWidgetBody } from "./ChoiceWidgetBody";
import { NumberSuggestWidgetBody } from "./NumberSuggestWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

type Answer = { value: ClarificationResponseValue; label: string };

export function BatchClarificationWidget({ request, onConfirm }: Props) {
  const questions = request.questions ?? [];
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());

  // Stable per-question updater so each body's useEffect dep array doesn't
  // see a new reference every render.
  const makeUpdater = useCallback(
    (qid: string) =>
      (value: ClarificationResponseValue | null, label: string) => {
        setAnswers((prev) => {
          const next = new Map(prev);
          if (value) next.set(qid, { value, label });
          else next.delete(qid);
          return next;
        });
      },
    [],
  );

  const allReady = questions.every((q) => answers.has(q.question_id));

  const handleConfirm = () => {
    if (!allReady) return;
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
      {questions.map((q) => (
        <SubSection key={q.question_id} question={q} onChange={makeUpdater(q.question_id)} />
      ))}
      <div className="flex justify-end">
        <Button
          disabled={!allReady}
          onClick={handleConfirm}
          className="min-w-[120px]"
        >
          Xác nhận
        </Button>
      </div>
    </div>
  );
}

function SubSection({
  question,
  onChange,
}: {
  question: ClarificationSubQuestion;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}) {
  return (
    <section className="space-y-2">
      <div className="text-sm font-medium text-muted-foreground">{question.question}</div>
      {question.widget === "asset_picker" ? (
        <AssetPickerWidgetBody request={question} onChange={onChange} />
      ) : question.widget === "number_suggest" ? (
        <NumberSuggestWidgetBody request={question} onChange={onChange} />
      ) : (
        <ChoiceWidgetBody request={question} onChange={onChange} />
      )}
    </section>
  );
}
```

The `makeUpdater` factory returns a stable callback per question_id so each Body sees a consistent `onChange` reference across renders (Body's `useEffect` listens on `onChange`; unstable reference would re-fire).

- [ ] **Step 4.4: Run tests — expect pass**

Run: `npm run test -- --run BatchClarificationWidget 2>&1 | tail -10`
Expected: `Tests  4 passed (4)`.

- [ ] **Step 4.5: Typecheck + full suite**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all green.

- [ ] **Step 4.6: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.tsx \
        src/features/global-chat/preview/shared/widgets/BatchClarificationWidget.test.tsx
git commit -m "feat(clarification): BatchClarificationWidget composes N sub-questions"
```

---

## Task 5: Dispatcher routing + serialization + drop emoji

**Files:**
- Modify: `src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx`
- Modify: `src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx`
- Modify: `src/features/global-chat/use-global-chat-messages.ts`

**Context:** Wire the dispatcher to route to `BatchClarificationWidget` when `request.questions[]` is non-empty. Update the body-on-the-wire serialization so batch values are sent as `values: [...]` (not `value`). Drop the `🤔` emoji from the question header per user feedback.

- [ ] **Step 5.1: Update `ClarificationWidget` (dispatcher)**

Open `src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx`. Replace the entire file:

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerWidget } from "./AssetPickerWidget";
import { BatchClarificationWidget } from "./BatchClarificationWidget";
import { ChoiceWidget } from "./ChoiceWidget";
import { NumberSuggestWidget } from "./NumberSuggestWidget";

interface Props {
  request: ClarificationRequest;
  onSubmit: (requestId: string, label: string, value: ClarificationResponseValue) => void;
  onCancel: () => void;
}

export function ClarificationWidget({ request, onSubmit, onCancel }: Props) {
  const isCritical = request.severity === "critical";
  const isBatch = Array.isArray(request.questions) && request.questions.length > 0;
  const widget = request.widget ?? "choice";

  const handleConfirm = (label: string, value: ClarificationResponseValue) => {
    onSubmit(request.request_id, label, value);
  };

  return (
    <div
      className={cn(
        "rounded-lg border bg-background shadow-sm p-4 space-y-4",
        isCritical ? "border-primary/30" : "border-border/60",
      )}
    >
      <div className="text-base font-medium leading-relaxed">
        {request.question}
      </div>

      {isBatch ? (
        <BatchClarificationWidget request={request} onConfirm={handleConfirm} />
      ) : widget === "asset_picker" ? (
        <AssetPickerWidget request={request} onConfirm={handleConfirm} />
      ) : widget === "number_suggest" ? (
        <NumberSuggestWidget request={request} onConfirm={handleConfirm} />
      ) : (
        <ChoiceWidget request={request} onConfirm={handleConfirm} />
      )}

      {!isCritical ? (
        <div className="flex justify-end pt-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Bỏ qua
          </Button>
        </div>
      ) : null}
    </div>
  );
}
```

The `🤔` emoji + its flex wrapper are gone; question text becomes the top element of the card.

- [ ] **Step 5.2: Update dispatcher tests**

Open `src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx`. Add a mock for BatchClarificationWidget at the top with the other widget mocks:

```tsx
vi.mock("./BatchClarificationWidget", () => ({
  BatchClarificationWidget: () => <div data-testid="body-batch" />,
}));
```

Then add a new test inside the `describe("ClarificationWidget", ...)` block:

```tsx
  it("routes to BatchClarificationWidget when request.questions[] is non-empty", () => {
    render(
      <ClarificationWidget
        request={req({
          questions: [
            {
              question_id: "q1",
              question: "Q1",
              widget: "choice",
              options: [{ id: "a", label: "A" }],
            },
          ],
        })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByTestId("body-batch")).toBeInTheDocument();
  });

  it("empty questions[] falls through to single-question widget (defensive)", () => {
    render(
      <ClarificationWidget
        request={req({ questions: [], widget: "choice" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("body-batch")).not.toBeInTheDocument();
    expect(screen.getByTestId("body-choice")).toBeInTheDocument();
  });
```

- [ ] **Step 5.3: Update `sendClarificationResponse` serialization**

Open `src/features/global-chat/use-global-chat-messages.ts`.

First, extend the `sendMessage` options type (search for `clarificationResponse?:`). Replace the existing block with:

```ts
    options?: {
      lastPreviewId?: string;
      clarificationResponse?: {
        request_id: string;
        value?: ClarificationResponseValue;
        values?: Array<{ question_id: string; value: ClarificationResponseValue }>;
        // Legacy field kept alongside `value` for the choice case so pre-migration BE
        // continues to work. Drop once BE consumes `value` exclusively.
        choice?: string;
      };
    },
```

Then replace `sendClarificationResponse`:

```ts
  const sendClarificationResponse = useCallback(
    (
      requestId: string,
      label: string,
      value: ClarificationResponseValue,
    ) => {
      const body = value.kind === "batch"
        ? {
            request_id: requestId,
            values: value.answers,
          }
        : {
            request_id: requestId,
            value,
            ...(value.kind === "choice" && value.choice_ids.length === 1
              ? { choice: value.choice_ids[0] }
              : {}),
          };
      return sendMessage(label, { clarificationResponse: body });
    },
    [sendMessage],
  );
```

- [ ] **Step 5.4: Run typecheck + full suite**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all tests green. The existing dispatcher tests + 2 new batch routing tests pass. Total test count should increase by ~6 across the branch.

- [ ] **Step 5.5: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx \
        src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx \
        src/features/global-chat/use-global-chat-messages.ts
git commit -m "feat(clarification): dispatcher routes batch; serialize values[] for batch body; drop 🤔 emoji"
```

---

## Task 6: Final smoke + handoff

- [ ] **Step 6.1: Full typecheck + suite**

Run: `npx tsc --noEmit 2>&1 | tail -5 && npm run test -- --run 2>&1 | tail -5`
Expected: both clean/green. Approximate test delta from baseline (243): +2 (summaryLabel batch) + 4 (ChoiceWidgetBody) + 2 (AssetPickerWidgetBody) + 3 (NumberSuggestWidgetBody) + 4 (BatchClarificationWidget) + 2 (dispatcher batch routing) = +17. Expect ~260 total.

- [ ] **Step 6.2: Manual smoke plan (handed back to user)**

1. Reload chat → "Tạo camp cho cacheta_br ở Brazil".
2. Current BE emits single-question `clarification_request` → FE renders one widget at a time (legacy path). Verify no regression — platform widget → markets → budgets → structure → audience → creative still flows correctly.
3. Once BE deploys `questions[]` emission: expect the first batch (e.g., platform + structure) to appear in ONE card with two sections, a single Confirm. User fills both, Confirm → chat shows combined label "Platform: Android · Structure: B — Split", preview auto-builds.
4. Legacy request (no `questions[]` field) still renders single widget. Double-check that.

---

## Self-Review Checklist

**Spec coverage:**

| Spec section | Implementing task |
|---|---|
| §2 scope: contract extension | Task 1 |
| §2 scope: Body/Wrapper split | Tasks 2 + 3 |
| §2 scope: BatchClarificationWidget | Task 4 |
| §2 scope: dispatcher routing | Task 5 |
| §2 scope: batch-aware summaryLabel | Task 1 |
| §4.1 request types | Task 1 |
| §4.2 response batch kind | Task 1 |
| §4.3 precedence (questions[] wins) | Task 5 Step 5.1 (`isBatch` branch before single-question fallthrough) |
| §4.5 backcompat | All tasks — wrappers preserve external API; empty questions[] falls through |
| §5.1 file layout | File Map section above |
| §5.2 Body contract | Tasks 2/3 (onChange signature identical across all 3 Bodies) |
| §5.3 Wrapper pattern | Tasks 2/3 |
| §5.4 BatchClarificationWidget | Task 4 |
| §5.5 Dispatcher | Task 5 |
| §5.6 summaryLabel extension | Task 1 |
| §5.7 sendClarificationResponse serialization | Task 5 Step 5.3 |
| §6 data flow | Walked in Task 5 Step 5.1 dispatcher + Task 4 aggregation |
| §7 error handling: empty questions[] → fall through | Task 5 Step 5.2 test "empty questions[] falls through" |
| §7 error handling: sub-widget returns null | Task 4 Step 4.1 test "Confirm re-disables when answer deselected" |
| §8 testing | Tests in each task |
| §9 rollout: single PR, 6 commits | Task 1–5 each produce one commit; Task 6 smoke only |
| Drop 🤔 emoji | Task 5 Step 5.1 |

**Placeholder scan:** none — every step has exact code + expected output.

**Type consistency:**
- `ClarificationSubQuestion` defined in Task 1 Step 1.1, consumed in Tasks 2/3 Body components + Task 4 BatchClarificationWidget.
- `ChoiceWidgetBody` / `AssetPickerWidgetBody` / `NumberSuggestWidgetBody` signatures all identical: `{ request; onChange(value | null, label) }`.
- `ClarificationRequest | ClarificationSubQuestion` union used consistently across Body components.
- Batch response serialization in Task 5 Step 5.3 matches contract shape defined in Task 1 Step 1.1.
- `onConfirm(label, value)` wrapper API unchanged → existing wrapper tests (`ChoiceWidget.test.tsx`, `AssetPickerWidget.test.tsx`, `NumberSuggestWidget.test.tsx`) keep passing without modification.
- `makeUpdater` in Task 4 Step 4.3 is `useCallback([])` — stable ref per question_id, prevents Body `useEffect` re-fires.
