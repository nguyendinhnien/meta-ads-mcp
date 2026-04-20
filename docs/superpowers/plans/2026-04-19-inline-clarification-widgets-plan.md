# Inline Clarification Widgets — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship 3 inline clarification widgets (`choice`, `asset_picker`, `number_suggest`) + a dispatcher that renders at the chat tail, replacing today's single-purpose `InlineClarificationCard`.

**Architecture:** New folder `src/features/global-chat/preview/shared/widgets/` holds one file per widget + a dispatcher + a types/helpers module. `ClarificationRequest` gains optional `widget`, `options_source`, `multiple`, `allow_custom`, `suggest_value`, `context` fields; `sendClarificationResponse` widens to carry a typed `ClarificationResponseValue`. Legacy BE shape (no `widget` field) falls through to `ChoiceWidget` with identical UX to today.

**Tech Stack:** React 19, TypeScript strict, Vitest + `@testing-library/react`, shadcn-ui (`Button`, `Select`, `Checkbox`), lucide-react.

**Spec:** `docs/superpowers/specs/2026-04-19-inline-clarification-widgets-design.md`

---

## File Map

**New:**

- `src/features/global-chat/preview/shared/widgets/clarification-value.ts`
- `src/features/global-chat/preview/shared/widgets/clarification-value.test.ts`
- `src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx`
- `src/features/global-chat/preview/shared/widgets/ChoiceWidget.test.tsx`
- `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx`
- `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.test.tsx`
- `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx`
- `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.test.tsx`
- `src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx`
- `src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx`

**Modified:**

- `src/features/global-chat/global-chat-contract.ts` — extend `ClarificationRequest`, export new `ClarificationResponseValue` type.
- `src/features/global-chat/use-global-chat-messages.ts` — widen `sendClarificationResponse` signature; adjust body serialization so chat request carries both the new `value` and the legacy `choice` during the transition.
- `src/features/global-chat/shell/ChatThread.tsx` — swap `InlineClarificationCard` → `ClarificationWidget`; update prop types.
- `src/features/global-chat/shell/ChatShell.tsx` — update `onClarificationSubmit` wiring to pass the typed value through.

**Deleted:**

- `src/features/global-chat/preview/shared/InlineClarificationCard.tsx`
- `src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx`

---

## Pre-flight

- [ ] **Step 0.1: Verify baseline green before starting**

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all tests pass (should be 212+ depending on what's already in).

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

---

## Task 1: Types + label helpers

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/clarification-value.ts`
- Create: `src/features/global-chat/preview/shared/widgets/clarification-value.test.ts`
- Modify: `src/features/global-chat/global-chat-contract.ts`

**Context:** Define the response-value union and the per-widget label summary helper (what shows in chat as the user's reply). Also extend `ClarificationRequest` with the new optional fields. This is the foundation — no UI yet.

Currently `ClarificationRequest` (in `global-chat-contract.ts` ~line 364) has: `request_id`, `question`, `options[]`, `severity`. `sendClarificationResponse` serializes to `{ request_id, choice }` in `use-global-chat-messages.ts` ~line 220.

- [ ] **Step 1.1: Extend `ClarificationRequest` + export response value type**

Edit `src/features/global-chat/global-chat-contract.ts`. Replace the existing `ClarificationRequest` type definition (around line 364) with:

```ts
export type ClarificationRequest = {
  request_id: string;
  question: string;
  options?: Array<{
    id: string;
    label: string;
    description?: string;
    default?: boolean;
    // BE may pre-annotate disabled options (V1 FE also computes this locally
    // for options_source = "audiences" + filter_by.country_codes).
    disabled?: boolean;
    disabled_reason?: string;
  }>;
  severity: "critical" | "soft";

  // Widget rendering — omit → "choice" (legacy backcompat).
  widget?: "choice" | "asset_picker" | "number_suggest";

  // For widget = "choice"
  options_source?: "audiences" | "countries" | "platforms";
  multiple?: boolean;
  allow_custom?: boolean;

  // For widget = "number_suggest"
  suggest_value?: number;

  // Echo-back so BE knows which field this answer fills + cross-field filter
  context?: {
    field?: string;
    filter_by?: {
      // V1: when options_source="audiences", FE runs validSavedAudiences
      // against each audience with these country codes to mark invalid ones.
      country_codes?: string[];
    };
  };
};

export type ClarificationResponseValue =
  | { kind: "choice"; choice_ids: string[]; custom?: string }
  | { kind: "asset_picker"; asset_codes: string[] }
  | { kind: "number_suggest"; amount: number };
```

Note: `options` is now optional because widget = `asset_picker` / `number_suggest` don't need it, and `choice` with `options_source` also doesn't. Callers that currently use `request.options` directly need a fallback — the legacy test/UI always had options, so the type change is safe but downstream code must guard with `request.options ?? []`.

- [ ] **Step 1.2: Write the failing helpers test**

Create `src/features/global-chat/preview/shared/widgets/clarification-value.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { summaryLabel } from "./clarification-value";

describe("summaryLabel", () => {
  it("choice with one picked option returns that label", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["opt_a"] },
        [{ id: "opt_a", label: "Option A" }, { id: "opt_b", label: "Option B" }],
      ),
    ).toBe("Option A");
  });

  it("choice with ≤3 picked options joins with ' · '", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["a", "b", "c"] },
        [
          { id: "a", label: "Alpha" },
          { id: "b", label: "Beta" },
          { id: "c", label: "Gamma" },
        ],
      ),
    ).toBe("Alpha · Beta · Gamma");
  });

  it("choice with >3 picked shows first 2 + count of remaining", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["a", "b", "c", "d"] },
        [
          { id: "a", label: "Alpha" },
          { id: "b", label: "Beta" },
          { id: "c", label: "Gamma" },
          { id: "d", label: "Delta" },
        ],
      ),
    ).toBe("Alpha · Beta · +2 more");
  });

  it("choice with only custom text echoes the custom string", () => {
    expect(
      summaryLabel({ kind: "choice", choice_ids: [], custom: "Something else" }, []),
    ).toBe("Something else");
  });

  it("choice with custom + pick shows label + '(also: custom)'", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["a"], custom: "And more" },
        [{ id: "a", label: "Alpha" }],
      ),
    ).toBe("Alpha · And more");
  });

  it("asset_picker summarizes count", () => {
    expect(
      summaryLabel({ kind: "asset_picker", asset_codes: ["a1", "a2", "a3"] }, []),
    ).toBe("Chọn 3 creatives");
  });

  it("asset_picker with 1 asset says 'Chọn 1 creative'", () => {
    expect(
      summaryLabel({ kind: "asset_picker", asset_codes: ["a1"] }, []),
    ).toBe("Chọn 1 creative");
  });

  it("number_suggest returns '$X/day'", () => {
    expect(summaryLabel({ kind: "number_suggest", amount: 50 }, [])).toBe("$50/day");
  });

  it("choice with unknown id falls back to id text", () => {
    expect(
      summaryLabel({ kind: "choice", choice_ids: ["unknown"] }, []),
    ).toBe("unknown");
  });
});
```

- [ ] **Step 1.3: Run test — expect failure**

Run: `npm run test -- --run clarification-value 2>&1 | tail -10`
Expected: "Cannot find module './clarification-value'" or similar.

- [ ] **Step 1.4: Implement the helpers module**

Create `src/features/global-chat/preview/shared/widgets/clarification-value.ts`:

```ts
import type { ClarificationResponseValue } from "../../../global-chat-contract";

export type ChoiceOption = {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;        // true → non-clickable, rendered greyed out
  disabled_reason?: string;  // short red text shown after label when disabled
};

// Summary string shown as the user's reply message in chat. Keep it short —
// BE uses `value` as the source of truth; this is a human-facing recap.
export function summaryLabel(
  value: ClarificationResponseValue,
  options: ChoiceOption[],
): string {
  switch (value.kind) {
    case "choice": {
      const labels = value.choice_ids.map((id) => {
        const hit = options.find((o) => o.id === id);
        return hit ? hit.label : id;
      });
      const parts: string[] = [];
      if (labels.length === 0) {
        // custom-only submission
      } else if (labels.length <= 3) {
        parts.push(labels.join(" · "));
      } else {
        parts.push(`${labels.slice(0, 2).join(" · ")} · +${labels.length - 2} more`);
      }
      if (value.custom) parts.push(value.custom);
      return parts.join(" · ") || "(empty)";
    }
    case "asset_picker": {
      const n = value.asset_codes.length;
      return n === 1 ? "Chọn 1 creative" : `Chọn ${n} creatives`;
    }
    case "number_suggest":
      return `$${value.amount}/day`;
  }
}
```

- [ ] **Step 1.5: Run test — expect pass**

Run: `npm run test -- --run clarification-value 2>&1 | tail -10`
Expected: `Tests  9 passed (9)`.

- [ ] **Step 1.6: Typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

- [ ] **Step 1.7: Commit**

```bash
git add src/features/global-chat/global-chat-contract.ts \
        src/features/global-chat/preview/shared/widgets/clarification-value.ts \
        src/features/global-chat/preview/shared/widgets/clarification-value.test.ts
git commit -m "feat(clarification): extend request type + add response value union + summary helper"
```

---

## Task 2: ChoiceWidget (single / multi / custom / options_source)

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/ChoiceWidget.test.tsx`

**Context:** `ChoiceWidget` replaces `InlineClarificationCard` and covers legacy chips/dropdown + new multi-select + optional free-text "Khác" input + pulling options from FE catalog via `options_source`. It's the widest surface of the feature — one widget, 4 render variants.

Existing `InlineClarificationCard.tsx` shows the base pattern we're replicating + extending:
- Chips when ≤6 single-select options, dropdown when >6.
- Severity border: critical → destructive, soft → yellow-500/60.
- `option.default: true` pre-selects on mount.
- Confirm disabled until selection made.

New behavior on top:
- `multiple: true` → checkbox list (regardless of count, with scroll for >10).
- `allow_custom: true` → "Khác: [___]" input appended.
- `options_source`:
  - `"audiences"` → `useKeys().keys.audiences ?? []` filtered by `workspace.manageAudienceIds` (same pattern as `use-composer-catalog.ts`). When `context.filter_by.country_codes` is set, run each audience through `validSavedAudiences(audience, { countries: codes.map(c => ({ code: c })) })` from `src/lib/utils.ts:1645`; invalid audiences become `disabled: true, disabled_reason: "No matching countries"` but still render (legacy tools show-but-disable UX).
  - `"countries"` → `useKeys().keys.countries ?? []` filtered by `workspace.manageCountries`.
  - `"platforms"` → hardcoded `[{id:"ios",label:"iOS"},{id:"android",label:"Android"},{id:"both",label:"Cả hai"}]`.
- Ready condition: at least one ENABLED selection OR non-empty custom text (when `allow_custom`). Disabled options cannot be picked; clicking them is a no-op.
- Disabled rendering: chip path → `opacity-50 cursor-not-allowed pointer-events-none` + red suffix `({disabled_reason})`. Checkbox path → `<Checkbox disabled>` + red suffix.

The widget calls `onConfirm(label, value)` where:
- `value: { kind: "choice", choice_ids: string[], custom?: string }`
- `label: summaryLabel(value, options)` — use the Task 1 helper.

Catalog shape (as used by `use-composer-catalog.ts`):
- `keys.audiences: Array<{ id: string; name: string }>` — `id` maps to option id, `name` to label.
- `keys.countries: Array<{ code: string; name: string }>` — `code` maps to option id, `name` to label.
- `workspace.manageAudienceIds?: string[]`, `workspace.manageCountries?: string[]` — optional filters (fall back to unfiltered if missing).

- [ ] **Step 2.1: Write the failing test file**

Create `src/features/global-chat/preview/shared/widgets/ChoiceWidget.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChoiceWidget } from "./ChoiceWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Stub the keys provider so audience/country catalogs can be injected in tests.
vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: {
      audiences: [
        {
          id: "aud_1",
          name: "Lookalike 1% US/UK",
          active: true,
          targeting: { geo_locations: { countries: ["US", "UK"] } },
        },
        {
          id: "aud_2",
          name: "Lookalike 5% US/UK",
          active: true,
          targeting: { geo_locations: { countries: ["US", "UK"] } },
        },
        {
          id: "aud_4",
          name: "VN targeting",
          active: true,
          targeting: { geo_locations: { countries: ["VN"] } },
        },
        {
          id: "aud_3",
          name: "Custom CRM",
          active: true,
          targeting: { geo_locations: { countries: ["US"] } },
        },
      ],
      countries: [
        { code: "US", name: "United States" },
        { code: "UK", name: "United Kingdom" },
        { code: "BR", name: "Brazil" },
      ],
      workspace: {
        manageAudienceIds: ["aud_1", "aud_2", "aud_4"],
        manageCountries: ["US", "UK"],
      },
    },
  }),
}));

function makeRequest(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_test",
    question: "Pick one",
    severity: "soft",
    options: [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
    ],
    ...partial,
  };
}

describe("ChoiceWidget", () => {
  it("single-select chips renders one button per option; picking + Confirm submits 1 choice_id", () => {
    const onConfirm = vi.fn();
    render(<ChoiceWidget request={makeRequest()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Alpha" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Alpha",
      { kind: "choice", choice_ids: ["a"] },
    );
  });

  it("switches to dropdown when options > 6", () => {
    const options = Array.from({ length: 8 }, (_, i) => ({ id: `o${i}`, label: `Opt ${i}` }));
    render(<ChoiceWidget request={makeRequest({ options })} onConfirm={vi.fn()} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    // No chip buttons.
    expect(screen.queryByRole("button", { name: "Opt 0" })).not.toBeInTheDocument();
  });

  it("multi-select: checkboxes render; picking 2 + Confirm submits both choice_ids", () => {
    const onConfirm = vi.fn();
    render(
      <ChoiceWidget
        request={makeRequest({ multiple: true })}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Alpha" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Beta" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Alpha · Beta",
      { kind: "choice", choice_ids: ["a", "b"] },
    );
  });

  it("allow_custom shows a 'Khác' text input; submitting with only custom text works", () => {
    const onConfirm = vi.fn();
    render(
      <ChoiceWidget
        request={makeRequest({ allow_custom: true })}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText(/khác/i), {
      target: { value: "Ý khác" },
    });
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Ý khác",
      { kind: "choice", choice_ids: [], custom: "Ý khác" },
    );
  });

  it("default option pre-selects on mount", () => {
    const req = makeRequest({
      options: [
        { id: "a", label: "Alpha", default: true },
        { id: "b", label: "Beta" },
      ],
    });
    render(<ChoiceWidget request={req} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Alpha" })).toHaveAttribute("aria-pressed", "true");
  });

  it("Confirm disabled when nothing selected and no custom text", () => {
    render(<ChoiceWidget request={makeRequest({ allow_custom: true })} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("options_source='audiences' reads from keys + filters by manageAudienceIds", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "audiences", multiple: true })}
        onConfirm={vi.fn()}
      />,
    );
    // manageAudienceIds = [aud_1, aud_2, aud_4]; aud_3 is filtered out.
    expect(screen.getByRole("checkbox", { name: "Lookalike 1% US/UK" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Lookalike 5% US/UK" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "VN targeting" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Custom CRM" })).not.toBeInTheDocument();
  });

  it("filter_by.country_codes disables audiences whose targeting doesn't match", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "audiences",
          multiple: true,
          context: { filter_by: { country_codes: ["US", "UK"] } },
        })}
        onConfirm={vi.fn()}
      />,
    );
    // US/UK targeted audiences remain enabled.
    expect(screen.getByRole("checkbox", { name: "Lookalike 1% US/UK" })).not.toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Lookalike 5% US/UK" })).not.toBeDisabled();
    // VN-only audience is disabled + shows the reason.
    expect(screen.getByRole("checkbox", { name: "VN targeting" })).toBeDisabled();
    expect(screen.getByText(/no matching countries/i)).toBeInTheDocument();
  });

  it("disabled audience cannot be picked (Confirm stays disabled after clicking it)", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "audiences",
          multiple: true,
          context: { filter_by: { country_codes: ["US", "UK"] } },
        })}
        onConfirm={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "VN targeting" }));
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("filter_by absent → all audiences enabled (no cross-field filter applied)", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "audiences",
          multiple: true,
        })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "VN targeting" })).not.toBeDisabled();
  });

  it("BE-supplied disabled option is rendered disabled with its reason", () => {
    const onConfirm = vi.fn();
    render(
      <ChoiceWidget
        request={makeRequest({
          options: [
            { id: "a", label: "Alpha" },
            { id: "b", label: "Beta", disabled: true, disabled_reason: "Locked by BE" },
          ],
        })}
        onConfirm={onConfirm}
      />,
    );
    const beta = screen.getByRole("button", { name: /beta/i });
    expect(beta).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(/locked by be/i)).toBeInTheDocument();
  });

  it("options_source='countries' reads from keys + filters by manageCountries", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "countries", multiple: true })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "United States" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "United Kingdom" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Brazil" })).not.toBeInTheDocument();
  });

  it("options_source='platforms' renders hardcoded iOS/Android/Both", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "platforms" })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "iOS" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Android" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cả hai/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2.2: Run — expect failure (module not found)**

Run: `npm run test -- --run ChoiceWidget 2>&1 | tail -15`
Expected: failure, "Cannot find module './ChoiceWidget'".

- [ ] **Step 2.3: Implement `ChoiceWidget`**

Create `src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx`:

```tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { validSavedAudiences } from "@/lib/utils";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { summaryLabel, type ChoiceOption } from "./clarification-value";

const CHIPS_THRESHOLD = 6;

const HARDCODED_PLATFORMS: ChoiceOption[] = [
  { id: "ios", label: "iOS" },
  { id: "android", label: "Android" },
  { id: "both", label: "Cả hai" },
];

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

function useResolvedOptions(request: ClarificationRequest): ChoiceOption[] {
  const { keys } = useKeys();
  return useMemo(() => {
    const src = request.options_source;
    if (src === "platforms") return HARDCODED_PLATFORMS;
    if (src === "audiences") {
      const all = keys.audiences ?? [];
      const manage = keys.workspace?.manageAudienceIds;
      const filtered = Array.isArray(manage)
        ? all.filter((a: { id: string }) => manage.includes(a.id))
        : all;
      const countryCodes = request.context?.filter_by?.country_codes;
      // Reuse the legacy validator; it expects { countries: Array<{ code }> }.
      const dataConfig = Array.isArray(countryCodes)
        ? { countries: countryCodes.map((c) => ({ code: c })) }
        : { countries: [] };
      return filtered.map((a: { id: string; name: string }) => {
        const check = Array.isArray(countryCodes) && countryCodes.length > 0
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
      const all = keys.countries ?? [];
      const manage = keys.workspace?.manageCountries;
      const filtered = Array.isArray(manage)
        ? all.filter((c: { code: string }) => manage.includes(c.code))
        : all;
      return filtered.map((c: { code: string; name: string }) => ({ id: c.code, label: c.name }));
    }
    // Explicit options from BE — honor disabled + disabled_reason if provided.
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
    keys.audiences,
    keys.countries,
    keys.workspace?.manageAudienceIds,
    keys.workspace?.manageCountries,
  ]);
}

export function ChoiceWidget({ request, onConfirm }: Props) {
  const options = useResolvedOptions(request);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState("");

  useEffect(() => {
    const defaultId = (request.options ?? []).find((o) => o.default)?.id;
    setPicked(defaultId ? new Set([defaultId]) : new Set());
    setCustom("");
  }, [request.request_id, request.options]);

  const multi = Boolean(request.multiple);
  const useDropdown = !multi && options.length > CHIPS_THRESHOLD;
  const allowCustom = Boolean(request.allow_custom);

  const togglePick = (opt: ChoiceOption) => {
    if (opt.disabled) return; // no-op for disabled options
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(opt.id)) next.delete(opt.id);
      else if (multi) next.add(opt.id);
      else return new Set([opt.id]);
      return next;
    });
  };

  // Ready when ≥1 ENABLED option picked, or (allow_custom and non-empty text).
  // Disabled picks can't land here (togglePick short-circuits), but we still
  // filter defensively in case state lagged behind a props change.
  const enabledPicked = Array.from(picked).filter(
    (id) => !options.find((o) => o.id === id)?.disabled,
  );
  const ready = enabledPicked.length > 0 || (allowCustom && custom.trim().length > 0);

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = {
      kind: "choice",
      choice_ids: enabledPicked,
      ...(allowCustom && custom.trim() ? { custom: custom.trim() } : {}),
    };
    onConfirm(summaryLabel(value, options), value);
  };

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
              <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : multi ? (
        <div className="flex flex-col gap-2 max-h-[220px] overflow-auto">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <label
                key={opt.id}
                className={cn(
                  "flex items-start gap-2 text-sm",
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                )}
              >
                <Checkbox
                  checked={active}
                  onCheckedChange={() => togglePick(opt)}
                  aria-label={opt.label}
                  disabled={disabled}
                />
                <span>
                  {opt.label}
                  {disabled && opt.disabled_reason ? (
                    <span className="ml-2 text-xs italic text-red-500">
                      {opt.disabled_reason}
                    </span>
                  ) : null}
                  {opt.description ? (
                    <span className="block text-xs text-muted-foreground">{opt.description}</span>
                  ) : null}
                </span>
              </label>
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
                  "px-3 py-1 rounded-full text-sm border",
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted",
                  disabled && "opacity-50 cursor-not-allowed pointer-events-none",
                )}
              >
                {opt.label}
                {disabled && opt.disabled_reason ? (
                  <span className="ml-2 text-xs italic text-red-500">
                    ({opt.disabled_reason})
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {allowCustom ? (
        <input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Khác: nhập nội dung..."
          className="w-full h-8 rounded-md border px-2 text-sm"
        />
      ) : null}

      <div className="flex justify-end">
        <Button size="sm" disabled={!ready} onClick={handleConfirm}>
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2.4: Run — expect pass**

Run: `npm run test -- --run ChoiceWidget 2>&1 | tail -10`
Expected: `Tests  13 passed (13)`.

- [ ] **Step 2.5: Typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

- [ ] **Step 2.6: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/ChoiceWidget.tsx \
        src/features/global-chat/preview/shared/widgets/ChoiceWidget.test.tsx
git commit -m "feat(clarification): ChoiceWidget — single/multi/custom/options_source"
```

---

## Task 3: AssetPickerWidget

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.test.tsx`

**Context:** Wraps the existing `AssetPickerField` (built in the previous sprint, at `src/features/global-chat/preview/shared/AssetPickerField.tsx`). That component is a controlled multi-select over the `AssetBrowser` Media Browser modal; its props are `{ value: AssetConfig[]; onChange: (v: AssetConfig[]) => void; disabled?: boolean }`. This widget owns the local selection state and the Confirm button.

Confirm disabled until ≥1 asset selected. Submits `{ kind: "asset_picker", asset_codes: AssetConfig.assetCode[] }`.

- [ ] **Step 3.1: Write the failing test file**

Create `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AssetPickerWidget } from "./AssetPickerWidget";
import type { AssetConfig } from "@/lib/types";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Stub AssetPickerField — tests exercise widget glue, not the picker modal.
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
            { assetCode: "asset_b", assetName: "Beta", assetType: "video" } as AssetConfig,
          ])
        }
      >
        stub-pick-two
      </button>
      <span data-testid="picker-count">{value.length}</span>
    </div>
  ),
}));

function makeRequest(): ClarificationRequest {
  return {
    request_id: "req_assets",
    question: "Chọn creative nào?",
    severity: "critical",
    widget: "asset_picker",
    context: { field: "ads[*].creative_ref" },
  };
}

describe("AssetPickerWidget", () => {
  it("Confirm disabled until ≥1 asset picked", () => {
    render(<AssetPickerWidget request={makeRequest()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("picking assets then Confirm submits kind='asset_picker' with asset_codes", () => {
    const onConfirm = vi.fn();
    render(<AssetPickerWidget request={makeRequest()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "stub-pick-two" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Chọn 2 creatives",
      { kind: "asset_picker", asset_codes: ["asset_a", "asset_b"] },
    );
  });
});
```

- [ ] **Step 3.2: Run — expect failure**

Run: `npm run test -- --run AssetPickerWidget 2>&1 | tail -10`
Expected: module-not-found failure.

- [ ] **Step 3.3: Implement**

Create `src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { AssetConfig } from "@/lib/types";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerField } from "../AssetPickerField";
import { summaryLabel } from "./clarification-value";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function AssetPickerWidget({ request, onConfirm }: Props) {
  const [assets, setAssets] = useState<AssetConfig[]>([]);

  useEffect(() => {
    setAssets([]);
  }, [request.request_id]);

  const ready = assets.length > 0;

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = {
      kind: "asset_picker",
      asset_codes: assets.map((a) => a.assetCode),
    };
    onConfirm(summaryLabel(value, []), value);
  };

  return (
    <div className="space-y-3">
      <AssetPickerField value={assets} onChange={setAssets} />
      <div className="flex justify-end">
        <Button size="sm" disabled={!ready} onClick={handleConfirm}>
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3.4: Run — expect pass**

Run: `npm run test -- --run AssetPickerWidget 2>&1 | tail -10`
Expected: `Tests  2 passed (2)`.

- [ ] **Step 3.5: Typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

- [ ] **Step 3.6: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/AssetPickerWidget.tsx \
        src/features/global-chat/preview/shared/widgets/AssetPickerWidget.test.tsx
git commit -m "feat(clarification): AssetPickerWidget — wraps AssetPickerField"
```

---

## Task 4: NumberSuggestWidget

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.test.tsx`

**Context:** Budget-with-AI-suggest widget. Input pre-fills from `request.suggest_value`; a chip labeled `Use suggest ($X)` resets the value. Confirm disabled when amount ≤ 0.

- [ ] **Step 4.1: Write the failing test file**

Create `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NumberSuggestWidget } from "./NumberSuggestWidget";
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

describe("NumberSuggestWidget", () => {
  it("pre-fills the input with suggest_value on mount", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("spinbutton")).toHaveValue(50);
  });

  it("'Use suggest ($X)' chip appears when suggest_value present", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: /use suggest.*\$50/i })).toBeInTheDocument();
  });

  it("clicking the suggest chip resets input to suggest_value", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "123" } });
    expect(input).toHaveValue(123);
    fireEvent.click(screen.getByRole("button", { name: /use suggest/i }));
    expect(input).toHaveValue(50);
  });

  it("Confirm disabled when amount ≤ 0", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "0" } });
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
    fireEvent.change(input, { target: { value: "-5" } });
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("Confirm submits kind='number_suggest' with the current amount", () => {
    const onConfirm = vi.fn();
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={onConfirm} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "80" } });
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "$80/day",
      { kind: "number_suggest", amount: 80 },
    );
  });

  it("works without suggest_value (no chip, empty input)", () => {
    render(<NumberSuggestWidget request={makeRequest({ suggest_value: undefined })} onConfirm={vi.fn()} />);
    expect(screen.getByRole("spinbutton")).toHaveValue(null);
    expect(screen.queryByRole("button", { name: /use suggest/i })).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 4.2: Run — expect failure**

Run: `npm run test -- --run NumberSuggestWidget 2>&1 | tail -10`
Expected: module-not-found failure.

- [ ] **Step 4.3: Implement**

Create `src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { summaryLabel } from "./clarification-value";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function NumberSuggestWidget({ request, onConfirm }: Props) {
  const suggest = request.suggest_value;
  const [amount, setAmount] = useState<number | "">(suggest ?? "");

  useEffect(() => {
    setAmount(suggest ?? "");
  }, [request.request_id, suggest]);

  const numeric = typeof amount === "number" ? amount : Number(amount);
  const ready = Number.isFinite(numeric) && numeric > 0;

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = { kind: "number_suggest", amount: numeric };
    onConfirm(summaryLabel(value, []), value);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm">$</span>
        <input
          type="number"
          value={amount}
          onChange={(e) => {
            const v = e.target.value;
            setAmount(v === "" ? "" : Number(v));
          }}
          className="w-full h-8 rounded-md border px-2 text-sm"
        />
        <span className="text-sm text-muted-foreground">/day</span>
      </div>
      {typeof suggest === "number" ? (
        <div>
          <button
            type="button"
            onClick={() => setAmount(suggest)}
            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs border bg-background hover:bg-muted"
          >
            Use suggest (${suggest})
          </button>
        </div>
      ) : null}
      <div className="flex justify-end">
        <Button size="sm" disabled={!ready} onClick={handleConfirm}>
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4.4: Run — expect pass**

Run: `npm run test -- --run NumberSuggestWidget 2>&1 | tail -10`
Expected: `Tests  6 passed (6)`.

- [ ] **Step 4.5: Typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

- [ ] **Step 4.6: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.tsx \
        src/features/global-chat/preview/shared/widgets/NumberSuggestWidget.test.tsx
git commit -m "feat(clarification): NumberSuggestWidget — budget input + suggest chip"
```

---

## Task 5: ClarificationWidget dispatcher + wire-up + delete old

**Files:**
- Create: `src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx`
- Create: `src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx`
- Modify: `src/features/global-chat/shell/ChatThread.tsx`
- Modify: `src/features/global-chat/shell/ChatShell.tsx`
- Modify: `src/features/global-chat/use-global-chat-messages.ts`
- Delete: `src/features/global-chat/preview/shared/InlineClarificationCard.tsx`
- Delete: `src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx`

**Context:** The dispatcher owns the severity-colored shell (border + question header + Cancel button) and selects the body widget based on `request.widget`. Widgets return their confirmation via `onConfirm(label, value)`, dispatcher bubbles it up via `onSubmit(requestId, label, value)`.

Callsites to swap:
- `ChatThread.tsx:76` — `<InlineClarificationCard>` → `<ClarificationWidget>`. Prop type changes from `onSubmit(rid, choiceId, choiceLabel)` to `onSubmit(rid, label, value: ClarificationResponseValue)`.
- `ChatShell.tsx:335-338` — update wiring to pass typed `value` to `sendClarificationResponse`.
- `use-global-chat-messages.ts:~386` — widen `sendClarificationResponse` signature + adjust body to carry both `value` (new) and `choice` (legacy) for choice-kind submissions during BE migration.

Legacy `choice` serialization for backcompat: when `value.kind === "choice"` and `value.choice_ids.length === 1`, include `choice: value.choice_ids[0]` alongside `value` in the `clarification_response` body. When kind is anything else, or `choice_ids.length !== 1`, only send `value`. This keeps today's BE happy without breaking future BE that consumes `value`.

- [ ] **Step 5.1: Write the dispatcher failing test file**

Create `src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ClarificationWidget } from "./ClarificationWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Keys stub so ChoiceWidget's useKeys doesn't throw during dispatcher tests.
vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { audiences: [], countries: [], workspace: {} } }),
}));

// Stub children so dispatcher tests only verify routing + shell.
vi.mock("./ChoiceWidget", () => ({
  ChoiceWidget: () => <div data-testid="body-choice" />,
}));
vi.mock("./AssetPickerWidget", () => ({
  AssetPickerWidget: () => <div data-testid="body-asset" />,
}));
vi.mock("./NumberSuggestWidget", () => ({
  NumberSuggestWidget: () => <div data-testid="body-number" />,
}));

function req(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_1",
    question: "Pick",
    severity: "soft",
    options: [{ id: "a", label: "A" }],
    ...partial,
  };
}

describe("ClarificationWidget", () => {
  it("routes widget='choice' to ChoiceWidget body", () => {
    render(
      <ClarificationWidget request={req({ widget: "choice" })} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByTestId("body-choice")).toBeInTheDocument();
  });

  it("routes widget='asset_picker' to AssetPickerWidget body", () => {
    render(
      <ClarificationWidget request={req({ widget: "asset_picker" })} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByTestId("body-asset")).toBeInTheDocument();
  });

  it("routes widget='number_suggest' to NumberSuggestWidget body", () => {
    render(
      <ClarificationWidget request={req({ widget: "number_suggest" })} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByTestId("body-number")).toBeInTheDocument();
  });

  it("widget omitted falls through to ChoiceWidget (legacy backcompat)", () => {
    render(<ClarificationWidget request={req()} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByTestId("body-choice")).toBeInTheDocument();
  });

  it("renders the question text in the header", () => {
    render(
      <ClarificationWidget
        request={req({ question: "Anh muốn gì?" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/anh muốn gì/i)).toBeInTheDocument();
  });

  it("severity 'critical' adds destructive border; Cancel button hidden", () => {
    const onCancel = vi.fn();
    render(
      <ClarificationWidget
        request={req({ severity: "critical" })}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    expect(screen.queryByRole("button", { name: /bỏ qua/i })).not.toBeInTheDocument();
  });

  it("severity 'soft' shows Cancel button; clicking bubbles onCancel", () => {
    const onCancel = vi.fn();
    render(
      <ClarificationWidget
        request={req({ severity: "soft" })}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /bỏ qua/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 5.2: Run — expect failure**

Run: `npm run test -- --run ClarificationWidget 2>&1 | tail -10`
Expected: module-not-found failure.

- [ ] **Step 5.3: Implement the dispatcher**

Create `src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx`:

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerWidget } from "./AssetPickerWidget";
import { ChoiceWidget } from "./ChoiceWidget";
import { NumberSuggestWidget } from "./NumberSuggestWidget";

interface Props {
  request: ClarificationRequest;
  onSubmit: (requestId: string, label: string, value: ClarificationResponseValue) => void;
  onCancel: () => void;
}

export function ClarificationWidget({ request, onSubmit, onCancel }: Props) {
  const isCritical = request.severity === "critical";
  const widget = request.widget ?? "choice";

  const handleConfirm = (label: string, value: ClarificationResponseValue) => {
    onSubmit(request.request_id, label, value);
  };

  return (
    <div className={cn(
      "rounded-md border-2 p-3 space-y-3 bg-background",
      isCritical ? "border-destructive" : "border-yellow-500/60",
    )}>
      <div className="text-sm font-medium">🤔 {request.question}</div>

      {widget === "asset_picker" ? (
        <AssetPickerWidget request={request} onConfirm={handleConfirm} />
      ) : widget === "number_suggest" ? (
        <NumberSuggestWidget request={request} onConfirm={handleConfirm} />
      ) : (
        <ChoiceWidget request={request} onConfirm={handleConfirm} />
      )}

      {!isCritical ? (
        <div className="flex justify-end">
          <Button size="sm" variant="ghost" onClick={onCancel}>Bỏ qua</Button>
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 5.4: Run dispatcher tests — expect pass**

Run: `npm run test -- --run ClarificationWidget 2>&1 | tail -10`
Expected: `Tests  7 passed (7)`.

- [ ] **Step 5.5: Widen `sendClarificationResponse` + body serialization**

Edit `src/features/global-chat/use-global-chat-messages.ts`.

5.5.a — In the `sendMessage` body builder (around line 213–223), find:

```ts
...(clarificationResponse ? { clarification_response: clarificationResponse } : {}),
```

Change the options typing so `clarificationResponse` can carry the new `value` field. Locate the `options?` type for `sendMessage` (around line 179) and adjust. Full replacement for the `sendMessage` options parameter type:

```ts
    options?: {
      lastPreviewId?: string;
      clarificationResponse?: {
        request_id: string;
        value: ClarificationResponseValue;
        // Legacy field kept alongside `value` for the choice case so pre-migration BE
        // continues to work. Drop once BE consumes `value` exclusively.
        choice?: string;
      };
    },
```

Add to imports at the top of the file (around line 10):

```ts
import type {
  CampaignManagePreviewEvent,
  ClarificationRequest,
  ClarificationResponseValue,
} from "./global-chat-contract";
```

5.5.b — Rewrite `sendClarificationResponse` (around line 385). Full replacement:

```ts
  const sendClarificationResponse = useCallback(
    (
      requestId: string,
      label: string,
      value: ClarificationResponseValue,
    ) =>
      sendMessage(label, {
        clarificationResponse: {
          request_id: requestId,
          value,
          // Legacy hint for BE that still expects `choice: "<id>"` on single-choice picks.
          ...(value.kind === "choice" && value.choice_ids.length === 1
            ? { choice: value.choice_ids[0] }
            : {}),
        },
      }),
    [sendMessage],
  );
```

- [ ] **Step 5.6: Update `ChatThread` to render `ClarificationWidget`**

Edit `src/features/global-chat/shell/ChatThread.tsx`.

Replace the import (around line 8):

```ts
import { ClarificationWidget } from "../preview/shared/widgets/ClarificationWidget";
```

Replace the JSX block (around line 76, inside the `{clarification ? (...)`) with:

```tsx
          <ClarificationWidget
            request={clarification}
            onSubmit={onClarificationSubmit}
            onCancel={onClarificationCancel}
          />
```

Update the `Props` type (search for `onClarificationSubmit` in ChatThread.tsx; currently typed as `(requestId: string, choiceId: string, choiceLabel: string) => void`). Replace with:

```ts
  onClarificationSubmit: (
    requestId: string,
    label: string,
    value: import("../global-chat-contract").ClarificationResponseValue,
  ) => void;
```

- [ ] **Step 5.7: Update `ChatShell` wiring**

Edit `src/features/global-chat/shell/ChatShell.tsx`. Around line 335, replace:

```tsx
              onClarificationSubmit={(rid, cid, label) => {
                setClarificationRequest(null);
                sendClarificationResponse(rid, label, cid);
              }}
```

with:

```tsx
              onClarificationSubmit={(rid, label, value) => {
                setClarificationRequest(null);
                sendClarificationResponse(rid, label, value);
              }}
```

- [ ] **Step 5.8: Delete the old `InlineClarificationCard`**

```bash
rm src/features/global-chat/preview/shared/InlineClarificationCard.tsx \
   src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx
```

- [ ] **Step 5.9: Run typecheck + full suite**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all tests green. Approximate count: baseline (212) − old InlineClarificationCard tests (~5) + helpers (9) + ChoiceWidget (13) + AssetPickerWidget (2) + NumberSuggestWidget (6) + ClarificationWidget (7) ≈ 244. Any integration test that used the old widget path should still pass because behavior matches legacy through the dispatcher.

If the `use-global-chat-messages` integration test (`use-global-chat-messages.test.ts` if present) asserts the body shape of `clarification_response`, update it — the new body carries `value` (always) + legacy `choice` (only for single-pick choice). Grep first to confirm:

```bash
grep -n "clarification_response" src/features/global-chat/use-global-chat-messages.test.ts 2>/dev/null || echo "(no messages integration test)"
```

If that file exists and asserts the old shape, adjust its expectation to match the new body.

- [ ] **Step 5.10: Commit**

```bash
git add src/features/global-chat/preview/shared/widgets/ClarificationWidget.tsx \
        src/features/global-chat/preview/shared/widgets/ClarificationWidget.test.tsx \
        src/features/global-chat/shell/ChatThread.tsx \
        src/features/global-chat/shell/ChatShell.tsx \
        src/features/global-chat/use-global-chat-messages.ts
git add -u src/features/global-chat/preview/shared/InlineClarificationCard.tsx \
           src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx
git commit -m "feat(clarification): dispatcher + swap InlineClarificationCard, widen response shape

ClarificationWidget routes request.widget to ChoiceWidget /
AssetPickerWidget / NumberSuggestWidget. ChatThread swaps to the
dispatcher; ChatShell wires the typed value through. sendClarification
Response signature widens to accept ClarificationResponseValue;
body carries both the new 'value' and the legacy 'choice' field for
single-pick choice during BE migration. Old InlineClarificationCard
removed."
```

---

## Task 6: Smoke check

- [ ] **Step 6.1: Full suite + typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -5 && npm run test -- --run 2>&1 | tail -5`
Expected: both clean/green.

- [ ] **Step 6.2: Manual smoke plan (user)**

Hand off to user with this plan:

1. Open a chat, kick off a flow that triggers the legacy `clarification_request` (BE still emitting no `widget`). Verify chips/dropdown appear and submit works — behavior identical to today.
2. Ask BE to emit `widget: "asset_picker"` for a test turn → `AssetPickerWidget` appears at chat tail → pick 2 assets → Confirm → user message shows "Chọn 2 creatives" and agent resumes.
3. Ask BE to emit `widget: "number_suggest"` with `suggest_value: 50` → NumberSuggestWidget pre-filled → Use suggest chip resets → Confirm → user message shows "$50/day".
4. Ask BE to emit `widget: "choice"` with `options_source: "audiences"` + `multiple: true` → checkbox list reflects workspace-filtered audiences → pick 2 → Confirm → user message summarizes.

---

## Self-Review Checklist

**Spec coverage:**

| Spec section | Task(s) |
|---|---|
| 2. Scope — extend ClarificationRequest | Task 1 |
| 2. Scope — extend clarification_response | Task 5 (Step 5.5) |
| 2. Scope — widgets folder + 3 widget files + dispatcher | Tasks 2–5 |
| 2. Scope — delete InlineClarificationCard | Task 5 (Step 5.8) |
| 2. Scope — widen sendClarificationResponse | Task 5 (Step 5.5) |
| 3.1 Request shape | Task 1 |
| 3.2 Response shape union | Task 1 |
| 3.4 Backcompat | Task 5 (Step 5.5 legacy `choice` field; dispatcher default to `"choice"`) |
| 4.1 choice widget (single/multi/custom/options_source) | Task 2 |
| 4.2 asset_picker widget | Task 3 |
| 4.3 number_suggest widget | Task 4 |
| 5.1 File map | File Map section above |
| 5.2 Dispatcher contract | Task 5 (Step 5.3) |
| 5.3 Data flow | Task 5 (Step 5.6 + 5.7) |
| 5.4 Hook signature widening | Task 5 (Step 5.5) |
| 5.5 options_source wiring | Task 2 (Step 2.3 `useResolvedOptions`) |
| 4.1 cross-field filter (filter_by.country_codes) | Task 2 (Step 2.3 `useResolvedOptions` validSavedAudiences call + Step 2.1 tests) |
| 4.1 ChoiceOption disabled/disabled_reason | Task 1 (Step 1.4 type) + Task 2 (Step 2.3 chip/checkbox disabled render) |
| 6. Error handling + fallbacks | Task 2 (Confirm disabled rules, disabled-pick no-op), Task 5 (legacy fallthrough) |
| 7. Testing | Tests in each task |
| 8. Rollout — single PR, 5-ish commits | Commits at each task end |

**Placeholder scan:** none — every step has exact code and expected output.

**Type consistency:**
- `ClarificationResponseValue` union defined in Task 1 Step 1.1, consumed in Tasks 2/3/4/5 verbatim.
- `ChoiceOption` defined in Task 1 Step 1.4 (`clarification-value.ts`), consumed in Task 2 Step 2.3.
- `onConfirm(label, value)` signature consistent across ChoiceWidget / AssetPickerWidget / NumberSuggestWidget.
- Dispatcher `onSubmit(requestId, label, value)` matches `sendClarificationResponse(requestId, label, value)` + `ChatThread.onClarificationSubmit` prop type.
- `summaryLabel(value, options)` — consumers in Tasks 2/3/4 pass the correct options arg (ChoiceWidget passes resolved options; AssetPicker/Number pass `[]`).
