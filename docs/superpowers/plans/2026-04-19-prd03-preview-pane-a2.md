# PRD-03 v2.4 Preview Pane Upgrade — A2 Sprint Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship FE artifact v2 shape + state machine render + composer form + rewrite all 3 preview variants behind feature flag. A3 (BE-coupled workspace edit + structural change + attribution) ships in a separate plan once BE endpoints are live in qc.

**Architecture:** Big-bang rewrite on existing variant files (`ChatPreviewEdit/Duplicate/Create.tsx`). New shared primitives under `preview/shared/` and field widgets under `preview/widgets/`. State machine is a pure function + hook, dispatched through widget edits. Composer path for CREATE replaces the Welcome quick-action prefill-chat behavior. Feature flag `NEXT_PUBLIC_PREVIEW_V2_ENABLED` gates the v2 render path; v1 stays intact as the fallback.

**Tech Stack:** Next.js 15, React 19, TypeScript strict, Vitest + @testing-library/react, shadcn-ui, sonner, Cypress.

**Reference spec:** `docs/superpowers/specs/2026-04-19-prd03-preview-pane-upgrade-design.md`
**Source PRD:** `/Users/lap60705/zps_ws/projects/zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-03-preview-pane-ux.md`

---

## Conventions

- **TDD:** Each component task writes failing tests first, confirms RED, implements, confirms GREEN, commits.
- **Unit tests:** `npm run test -- <path>` for single file, `npm run test` for all.
- **Typecheck:** `npx tsc --noEmit` after every task that touches types.
- **File paths:** absolute from repo root `/Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator/`.
- **Commit style:** `feat(preview): ...`, `refactor(preview): ...`, etc. One commit per task.
- **Feature flag:** `process.env.NEXT_PUBLIC_PREVIEW_V2_ENABLED === "true"` — set in `.env.np.local` to enable in dev.
- **Reference tool-mode:** when implementing `ComposerForm` (Task 12), read `src/components/layout/pages/campaign-creator/home.tsx` lines 960-1000 to mirror enum values for `objective` + `optimization_goal` — do NOT import that component, just copy the enum string constants.

---

## Task 1: v2 contract types

**Files:**
- Modify: `src/features/global-chat/global-chat-contract.ts`

- [ ] **Step 1: Add v2 types after existing contract types**

Append new exports after `CampaignManageReasoningBundleEvent` (around line 227, before the event union):

```ts
// --- PRD-03 v2.4 artifact v2 shape ---

export type PreviewState = "proposed" | "editing" | "validated" | "locked";

export type ArtifactKind = "create_preview" | "edit_preview" | "duplicate_preview";

export type FieldPath = string;

export type AgentIntentSource =
  | "agent_brief_parse"
  | "composer_form"
  | "source_campaign"
  | "duplicate_source"
  | "structural_change";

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
```

- [ ] **Step 2: Extend `CampaignManagePreviewPayload` with optional v2 fields**

Replace the existing `CampaignManagePreviewPayload` definition with:

```ts
export type CampaignManagePreviewPayload = {
  type: "campaign_manage";
  previewId: string;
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
};
```

- [ ] **Step 3: Add v2 helper `isV2Artifact`**

Below `mergeCampaignManagePreview`:

```ts
/**
 * True once the payload carries PRD-03 v2.4 fields. Used to pick v2
 * render path vs v1 readonly-gate fallback during the rollout window.
 */
export function isV2Artifact(payload: CampaignManagePreviewPayload | null | undefined): boolean {
  return payload?.preview_state !== undefined;
}
```

- [ ] **Step 4: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/global-chat-contract.ts
git commit -m "feat(preview): extend payload with PRD-03 v2.4 artifact v2 fields"
```

---

## Task 2: preview-state-machine pure transitions

**Files:**
- Create: `src/features/global-chat/preview/state/preview-state-machine.ts`
- Test: `src/features/global-chat/preview/state/preview-state-machine.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// src/features/global-chat/preview/state/preview-state-machine.test.ts
import { describe, it, expect } from "vitest";
import { transition, canTransition, type PreviewEvent } from "./preview-state-machine";

describe("preview-state-machine", () => {
  it("proposed + field_edit → editing", () => {
    expect(transition("proposed", { type: "field_edit" })).toBe("editing");
  });

  it("editing + validate_pass → validated", () => {
    expect(transition("editing", { type: "validate_pass" })).toBe("validated");
  });

  it("editing + validate_fail → editing (self)", () => {
    expect(transition("editing", { type: "validate_fail" })).toBe("editing");
  });

  it("editing + reset_all → proposed", () => {
    expect(transition("editing", { type: "reset_all" })).toBe("proposed");
  });

  it("validated + field_edit → editing", () => {
    expect(transition("validated", { type: "field_edit" })).toBe("editing");
  });

  it("validated + submit_ok → locked", () => {
    expect(transition("validated", { type: "submit_ok" })).toBe("locked");
  });

  it("validated + submit_superseded → validated (self, error shown)", () => {
    expect(transition("validated", { type: "submit_superseded" })).toBe("validated");
  });

  it("locked is terminal — any event returns locked", () => {
    expect(transition("locked", { type: "field_edit" })).toBe("locked");
    expect(transition("locked", { type: "submit_ok" })).toBe("locked");
  });

  it("canTransition blocks invalid paths", () => {
    expect(canTransition("proposed", { type: "submit_ok" })).toBe(false);
    expect(canTransition("proposed", { type: "field_edit" })).toBe(true);
  });

  it("canTransition allows valid paths", () => {
    expect(canTransition("editing", { type: "validate_pass" })).toBe(true);
    expect(canTransition("editing", { type: "submit_ok" })).toBe(false);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL (module missing)**

```bash
npm run test -- src/features/global-chat/preview/state/preview-state-machine.test.ts
```

- [ ] **Step 3: Implement**

```ts
// src/features/global-chat/preview/state/preview-state-machine.ts
import type { PreviewState } from "../../global-chat-contract";

export type PreviewEvent =
  | { type: "field_edit" }
  | { type: "field_reset"; only_path?: string }
  | { type: "reset_all" }
  | { type: "validate_pass" }
  | { type: "validate_fail" }
  | { type: "validate_revision_conflict" }
  | { type: "submit_ok" }
  | { type: "submit_superseded" };

const VALID: Record<PreviewState, Partial<Record<PreviewEvent["type"], PreviewState>>> = {
  proposed: {
    field_edit: "editing",
  },
  editing: {
    field_edit: "editing",
    validate_pass: "validated",
    validate_fail: "editing",
    validate_revision_conflict: "proposed",
    reset_all: "proposed",
    field_reset: "editing",
  },
  validated: {
    field_edit: "editing",
    reset_all: "proposed",
    submit_ok: "locked",
    submit_superseded: "validated",
  },
  locked: {},
};

export function transition(state: PreviewState, event: PreviewEvent): PreviewState {
  return VALID[state][event.type] ?? state;
}

export function canTransition(state: PreviewState, event: PreviewEvent): boolean {
  return VALID[state][event.type] !== undefined;
}
```

- [ ] **Step 4: Run test — expect PASS (11 tests)**

```bash
npm run test -- src/features/global-chat/preview/state/preview-state-machine.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/state/preview-state-machine.ts src/features/global-chat/preview/state/preview-state-machine.test.ts
git commit -m "feat(preview): add preview-state-machine pure transition fn"
```

---

## Task 3: use-preview-state hook

**Files:**
- Create: `src/features/global-chat/preview/state/use-preview-state.ts`
- Test: `src/features/global-chat/preview/state/use-preview-state.test.ts`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/state/use-preview-state.test.ts
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePreviewState } from "./use-preview-state";
import type { CampaignManagePreviewPayload } from "../../global-chat-contract";

function makeBundle(overrides: Partial<CampaignManagePreviewPayload> = {}): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "prv_1",
    preview_state: "proposed",
    revision: 0,
    artifact_kind: "edit_preview",
    parent_preview_id: null,
    agent_intent: { summary: "s", assumptions: [], source: "source_campaign" },
    editable_fields: {},
    ...overrides,
  };
}

describe("usePreviewState", () => {
  it("initial state mirrors payload.preview_state", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    expect(result.current.state).toBe("proposed");
    expect(result.current.revision).toBe(0);
  });

  it("field_edit dispatches to editing, tracks dirty patch", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => {
      result.current.editField("campaigns[0].daily_budget", 50, 75);
    });
    expect(result.current.state).toBe("editing");
    expect(result.current.dirtyPatches["campaigns[0].daily_budget"]).toEqual({ old: 50, new: 75 });
  });

  it("resetField clears path + returns to proposed when no other dirty", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => result.current.editField("campaigns[0].daily_budget", 50, 75));
    act(() => result.current.resetField("campaigns[0].daily_budget"));
    expect(result.current.state).toBe("proposed");
    expect(result.current.dirtyPatches["campaigns[0].daily_budget"]).toBeUndefined();
  });

  it("resetAll clears all patches + returns to proposed", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => {
      result.current.editField("a.budget", 50, 75);
      result.current.editField("a.status", "ACTIVE", "PAUSED");
    });
    act(() => result.current.resetAll());
    expect(result.current.state).toBe("proposed");
    expect(Object.keys(result.current.dirtyPatches)).toHaveLength(0);
  });

  it("markValidated bumps revision + clears dirty", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => result.current.editField("a.budget", 50, 75));
    act(() => result.current.markValidated());
    expect(result.current.state).toBe("validated");
    expect(result.current.revision).toBe(1);
    expect(Object.keys(result.current.dirtyPatches)).toHaveLength(0);
  });

  it("markFieldErrors keeps editing + populates errors", () => {
    const { result } = renderHook(() => usePreviewState(makeBundle()));
    act(() => result.current.editField("a.name", "", "bad"));
    act(() => result.current.markFieldErrors({ "a.name": "format invalid" }));
    expect(result.current.state).toBe("editing");
    expect(result.current.fieldErrors["a.name"]).toBe("format invalid");
  });

  it("when payload.preview_state is undefined, hook defaults to 'proposed'", () => {
    const { result } = renderHook(() => usePreviewState({ ...makeBundle(), preview_state: undefined }));
    expect(result.current.state).toBe("proposed");
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/state/use-preview-state.test.ts
```

- [ ] **Step 3: Implement**

```ts
// src/features/global-chat/preview/state/use-preview-state.ts
import { useState, useCallback, useMemo } from "react";
import { transition, type PreviewEvent } from "./preview-state-machine";
import type { CampaignManagePreviewPayload, FieldPath, PreviewState } from "../../global-chat-contract";

export type DirtyPatch = { old: unknown; new: unknown };

export type PreviewStateHandle = {
  state: PreviewState;
  revision: number;
  dirtyPatches: Record<FieldPath, DirtyPatch>;
  fieldErrors: Record<FieldPath, string>;
  editField: (path: FieldPath, oldValue: unknown, newValue: unknown) => void;
  resetField: (path: FieldPath) => void;
  resetAll: () => void;
  markValidated: () => void;
  markFieldErrors: (errors: Record<FieldPath, string>) => void;
  markRevisionConflict: () => void;
  markSubmitOk: () => void;
  markSubmitSuperseded: () => void;
};

export function usePreviewState(payload: CampaignManagePreviewPayload | null): PreviewStateHandle {
  const initialState: PreviewState = payload?.preview_state ?? "proposed";
  const initialRevision = payload?.revision ?? 0;

  const [state, setState] = useState<PreviewState>(initialState);
  const [revision, setRevision] = useState<number>(initialRevision);
  const [dirtyPatches, setDirtyPatches] = useState<Record<FieldPath, DirtyPatch>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<FieldPath, string>>({});

  const dispatch = useCallback((event: PreviewEvent) => {
    setState((prev) => transition(prev, event));
  }, []);

  const editField = useCallback((path: FieldPath, oldValue: unknown, newValue: unknown) => {
    setDirtyPatches((prev) => ({ ...prev, [path]: { old: oldValue, new: newValue } }));
    dispatch({ type: "field_edit" });
  }, [dispatch]);

  const resetField = useCallback((path: FieldPath) => {
    setDirtyPatches((prev) => {
      const { [path]: _dropped, ...rest } = prev;
      if (Object.keys(rest).length === 0) dispatch({ type: "reset_all" });
      return rest;
    });
    setFieldErrors((prev) => {
      const { [path]: _dropped, ...rest } = prev;
      return rest;
    });
  }, [dispatch]);

  const resetAll = useCallback(() => {
    setDirtyPatches({});
    setFieldErrors({});
    dispatch({ type: "reset_all" });
  }, [dispatch]);

  const markValidated = useCallback(() => {
    setDirtyPatches({});
    setFieldErrors({});
    setRevision((r) => r + 1);
    dispatch({ type: "validate_pass" });
  }, [dispatch]);

  const markFieldErrors = useCallback((errors: Record<FieldPath, string>) => {
    setFieldErrors(errors);
    dispatch({ type: "validate_fail" });
  }, [dispatch]);

  const markRevisionConflict = useCallback(() => {
    setDirtyPatches({});
    setFieldErrors({});
    dispatch({ type: "validate_revision_conflict" });
  }, [dispatch]);

  const markSubmitOk = useCallback(() => {
    dispatch({ type: "submit_ok" });
  }, [dispatch]);

  const markSubmitSuperseded = useCallback(() => {
    dispatch({ type: "submit_superseded" });
  }, [dispatch]);

  return useMemo(() => ({
    state,
    revision,
    dirtyPatches,
    fieldErrors,
    editField,
    resetField,
    resetAll,
    markValidated,
    markFieldErrors,
    markRevisionConflict,
    markSubmitOk,
    markSubmitSuperseded,
  }), [state, revision, dirtyPatches, fieldErrors, editField, resetField, resetAll, markValidated, markFieldErrors, markRevisionConflict, markSubmitOk, markSubmitSuperseded]);
}
```

- [ ] **Step 4: Run — expect PASS (7 tests)**

```bash
npm run test -- src/features/global-chat/preview/state/use-preview-state.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/state/use-preview-state.ts src/features/global-chat/preview/state/use-preview-state.test.ts
git commit -m "feat(preview): add usePreviewState hook (dirty patch + field errors)"
```

---

## Task 4: AgentIntentHeader (compact/expand)

**Files:**
- Create: `src/features/global-chat/preview/shared/AgentIntentHeader.tsx`
- Test: `src/features/global-chat/preview/shared/AgentIntentHeader.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/shared/AgentIntentHeader.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AgentIntentHeader } from "./AgentIntentHeader";
import type { AgentIntent } from "../../global-chat-contract";

function makeIntent(overrides: Partial<AgentIntent> = {}): AgentIntent {
  return {
    summary: "Tăng budget adset X từ $50 → $75",
    assumptions: ["Audience unchanged", "Creative unchanged"],
    source: "source_campaign",
    ...overrides,
  };
}

describe("AgentIntentHeader", () => {
  it("renders summary collapsed by default", () => {
    render(<AgentIntentHeader intent={makeIntent()} />);
    expect(screen.getByText(/Tăng budget adset/)).toBeInTheDocument();
    expect(screen.queryByText(/Audience unchanged/)).toBeNull();
  });

  it("expand button reveals assumptions", () => {
    render(<AgentIntentHeader intent={makeIntent()} />);
    fireEvent.click(screen.getByRole("button", { name: /expand/i }));
    expect(screen.getByText(/Audience unchanged/)).toBeInTheDocument();
    expect(screen.getByText(/Creative unchanged/)).toBeInTheDocument();
  });

  it("shows source chip", () => {
    render(<AgentIntentHeader intent={makeIntent()} />);
    expect(screen.getByText(/source_campaign/i)).toBeInTheDocument();
  });

  it("hides expand button when no assumptions", () => {
    render(<AgentIntentHeader intent={makeIntent({ assumptions: [] })} />);
    expect(screen.queryByRole("button", { name: /expand/i })).toBeNull();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/shared/AgentIntentHeader.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/shared/AgentIntentHeader.tsx
"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, TargetIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AgentIntent } from "../../global-chat-contract";

interface Props {
  intent: AgentIntent;
}

export function AgentIntentHeader({ intent }: Props) {
  const [expanded, setExpanded] = useState(false);
  const hasAssumptions = intent.assumptions.length > 0;
  const ChevronIcon = expanded ? ChevronDownIcon : ChevronRightIcon;

  return (
    <div className="rounded-md border bg-muted/30 p-2 space-y-1 text-xs">
      <div className="flex items-start gap-2">
        <TargetIcon className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate" title={intent.summary}>
            {intent.summary}
          </div>
        </div>
        <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
          {intent.source}
        </Badge>
        {hasAssumptions ? (
          <button
            type="button"
            aria-label={expanded ? "collapse intent" : "expand intent"}
            onClick={() => setExpanded((v) => !v)}
            className="text-muted-foreground hover:text-foreground shrink-0"
          >
            <ChevronIcon className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      {expanded && hasAssumptions ? (
        <ul className={cn("pl-6 space-y-0.5 text-muted-foreground")}>
          {intent.assumptions.map((a, i) => (
            <li key={i} className="list-disc list-inside">{a}</li>
          ))}
        </ul>
      ) : null}
      {intent.last_updated_at ? (
        <div className="pl-6 text-[10px] text-muted-foreground">
          last updated: {intent.last_updated_at}
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 4: Run — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/shared/AgentIntentHeader.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/shared/AgentIntentHeader.tsx src/features/global-chat/preview/shared/AgentIntentHeader.test.tsx
git commit -m "feat(preview): add AgentIntentHeader compact/expand component"
```

---

## Task 5: AgentIntentGate (CREATE phase 1)

**Files:**
- Create: `src/features/global-chat/preview/shared/AgentIntentGate.tsx`
- Test: `src/features/global-chat/preview/shared/AgentIntentGate.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/shared/AgentIntentGate.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AgentIntentGate } from "./AgentIntentGate";
import type { AgentIntent } from "../../global-chat-contract";

function makeIntent(overrides: Partial<AgentIntent> = {}): AgentIntent {
  return {
    summary: "Tạo campaign AEO cho Hay Day, US+UK, $100/day × 2 adsets",
    assumptions: [
      "Audience = lookalike_1pct_ltv30",
      "Optimization goal = APP_INSTALLS",
      "Creative copy = EN-US",
    ],
    source: "agent_brief_parse",
    ...overrides,
  };
}

describe("AgentIntentGate", () => {
  it("renders summary + all assumptions prominently (not collapsed)", () => {
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={vi.fn()}
        onRebuild={vi.fn()}
      />,
    );
    expect(screen.getByText(/Tạo campaign AEO cho Hay Day/)).toBeInTheDocument();
    expect(screen.getByText(/Audience = lookalike_1pct_ltv30/)).toBeInTheDocument();
    expect(screen.getByText(/Optimization goal = APP_INSTALLS/)).toBeInTheDocument();
    expect(screen.getByText(/Creative copy = EN-US/)).toBeInTheDocument();
  });

  it("shows structure overview line", () => {
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={vi.fn()}
        onRebuild={vi.fn()}
      />,
    );
    expect(screen.getByText(/1 campaign/i)).toBeInTheDocument();
    expect(screen.getByText(/2 adsets/i)).toBeInTheDocument();
    expect(screen.getByText(/6 ads/i)).toBeInTheDocument();
  });

  it("Confirm intent calls onConfirm", () => {
    const onConfirm = vi.fn();
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={onConfirm}
        onRebuild={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /confirm intent/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("Rebuild calls onRebuild", () => {
    const onRebuild = vi.fn();
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={vi.fn()}
        onRebuild={onRebuild}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /rebuild/i }));
    expect(onRebuild).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/shared/AgentIntentGate.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/shared/AgentIntentGate.tsx
"use client";

import { TargetIcon, AlertTriangleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AgentIntent } from "../../global-chat-contract";

interface Props {
  intent: AgentIntent;
  totals: { campaigns: number; adsets: number; ads: number };
  onConfirm: () => void;
  onRebuild: () => void;
}

export function AgentIntentGate({ intent, totals, onConfirm, onRebuild }: Props) {
  return (
    <div className="p-4 space-y-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <TargetIcon className="h-4 w-4 text-primary" />
          <div className="text-xs font-semibold uppercase tracking-wider">Agent intent</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-muted-foreground uppercase">Summary</div>
          <p className="text-sm mt-1">{intent.summary}</p>
        </div>
        {intent.assumptions.length > 0 ? (
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase">Assumptions (agent tự suy ra)</div>
            <ul className="mt-1 text-sm space-y-1 pl-4">
              {intent.assumptions.map((a, i) => (
                <li key={i} className="list-disc">{a}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="text-xs text-muted-foreground">
          Structure: <span className="font-medium">{totals.campaigns} campaign · {totals.adsets} adsets · {totals.ads} ads</span>
        </div>
      </div>

      <div className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-2 flex items-start gap-2 text-xs">
        <AlertTriangleIcon className="h-3.5 w-3.5 mt-0.5 text-yellow-600 shrink-0" />
        <span>Khẳng định intent TRƯỚC khi tweak detail. Nếu 1 assumption sai, click &quot;Rebuild&quot; để agent re-parse.</span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" onClick={onRebuild}>Rebuild</Button>
        <Button onClick={onConfirm} className="flex-1">Confirm intent & open workspace</Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/shared/AgentIntentGate.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/shared/AgentIntentGate.tsx src/features/global-chat/preview/shared/AgentIntentGate.test.tsx
git commit -m "feat(preview): add AgentIntentGate CREATE phase 1 component"
```

---

## Task 6: DiffDisplay (before → [after])

**Files:**
- Create: `src/features/global-chat/preview/shared/DiffDisplay.tsx`
- Test: `src/features/global-chat/preview/shared/DiffDisplay.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/shared/DiffDisplay.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiffDisplay } from "./DiffDisplay";

describe("DiffDisplay", () => {
  it("renders before → after with arrow", () => {
    render(<DiffDisplay before="$50.00" after="$75.00" />);
    expect(screen.getByText("$50.00")).toBeInTheDocument();
    expect(screen.getByText("$75.00")).toBeInTheDocument();
    expect(screen.getByText("→")).toBeInTheDocument();
  });

  it("applies destructive tone when before === after (shouldn't happen, defensive)", () => {
    render(<DiffDisplay before="same" after="same" />);
    expect(screen.getByText("same").parentElement?.className).toMatch(/text-muted/);
  });

  it("shows optional delta label (e.g. +50%)", () => {
    render(<DiffDisplay before={50} after={75} delta="+50%" />);
    expect(screen.getByText("+50%")).toBeInTheDocument();
  });

  it("accepts number values via toString", () => {
    render(<DiffDisplay before={50} after={75} />);
    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("75")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/shared/DiffDisplay.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/shared/DiffDisplay.tsx
"use client";

import { cn } from "@/lib/utils";

interface Props {
  before: string | number;
  after: string | number;
  delta?: string;
}

export function DiffDisplay({ before, after, delta }: Props) {
  const changed = String(before) !== String(after);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", !changed && "text-muted-foreground")}>
      <span className="font-mono tabular-nums">{String(before)}</span>
      <span className="text-muted-foreground" aria-hidden="true">→</span>
      <span className={cn("font-mono tabular-nums font-semibold", changed && "text-primary")}>
        {String(after)}
      </span>
      {delta ? (
        <span className="text-xs text-yellow-600">({delta})</span>
      ) : null}
    </span>
  );
}
```

- [ ] **Step 4: Run — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/shared/DiffDisplay.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/shared/DiffDisplay.tsx src/features/global-chat/preview/shared/DiffDisplay.test.tsx
git commit -m "feat(preview): add DiffDisplay before/after inline widget"
```

---

## Task 7: TextWidget

**Files:**
- Create: `src/features/global-chat/preview/widgets/TextWidget.tsx`
- Test: `src/features/global-chat/preview/widgets/TextWidget.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/widgets/TextWidget.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TextWidget } from "./TextWidget";

describe("TextWidget", () => {
  it("renders current value", () => {
    render(<TextWidget path="a.name" currentValue="hello" agentValue="hello" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByDisplayValue("hello")).toBeInTheDocument();
  });

  it("shows dirty dot when currentValue !== agentValue", () => {
    render(<TextWidget path="a.name" currentValue="edited" agentValue="hello" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByTestId("dirty-dot")).toBeInTheDocument();
  });

  it("hides dirty dot when values match", () => {
    render(<TextWidget path="a.name" currentValue="hello" agentValue="hello" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.queryByTestId("dirty-dot")).toBeNull();
  });

  it("onEdit fires on change", () => {
    const onEdit = vi.fn();
    render(<TextWidget path="a.name" currentValue="hello" agentValue="hello" onEdit={onEdit} onReset={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "world" } });
    expect(onEdit).toHaveBeenCalledWith("a.name", "hello", "world");
  });

  it("reset button fires onReset for path", () => {
    const onReset = vi.fn();
    render(<TextWidget path="a.name" currentValue="edited" agentValue="hello" onEdit={vi.fn()} onReset={onReset} />);
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));
    expect(onReset).toHaveBeenCalledWith("a.name");
  });

  it("shows field error when provided", () => {
    render(<TextWidget path="a.name" currentValue="bad" agentValue="hello" error="format invalid" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByText("format invalid")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/widgets/TextWidget.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/widgets/TextWidget.tsx
"use client";

import { RotateCcwIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  path: string;
  currentValue: string;
  agentValue: string;
  maxLength?: number;
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
}

export function TextWidget({ path, currentValue, agentValue, maxLength, error, onEdit, onReset }: Props) {
  const dirty = String(currentValue) !== String(agentValue);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <Input
          value={currentValue ?? ""}
          onChange={(e) => onEdit(path, currentValue, e.target.value)}
          maxLength={maxLength}
          className={cn("h-8 text-sm", error && "border-destructive")}
        />
        {dirty ? (
          <div data-testid="dirty-dot" className="h-2 w-2 rounded-full bg-yellow-500 shrink-0" />
        ) : null}
        {dirty ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Reset field"
            onClick={() => onReset(path)}
            className="h-6 w-6 shrink-0"
          >
            <RotateCcwIcon className="h-3 w-3" />
          </Button>
        ) : null}
      </div>
      {dirty ? (
        <div className="text-[10px] text-muted-foreground">
          Agent suggested: <span className="font-mono">{agentValue}</span>
        </div>
      ) : null}
      {error ? <div className="text-xs text-destructive">{error}</div> : null}
    </div>
  );
}
```

- [ ] **Step 4: Run — expect PASS (6 tests)**

```bash
npm run test -- src/features/global-chat/preview/widgets/TextWidget.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/widgets/TextWidget.tsx src/features/global-chat/preview/widgets/TextWidget.test.tsx
git commit -m "feat(preview): add TextWidget with dirty dot + reset"
```

---

## Task 8: NumberWidget + ToggleWidget

**Files:**
- Create: `src/features/global-chat/preview/widgets/NumberWidget.tsx`
- Create: `src/features/global-chat/preview/widgets/ToggleWidget.tsx`
- Test: `src/features/global-chat/preview/widgets/NumberWidget.test.tsx`
- Test: `src/features/global-chat/preview/widgets/ToggleWidget.test.tsx`

- [ ] **Step 1: Write failing tests for NumberWidget**

```tsx
// src/features/global-chat/preview/widgets/NumberWidget.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NumberWidget } from "./NumberWidget";

describe("NumberWidget", () => {
  it("renders numeric value", () => {
    render(<NumberWidget path="a.budget" currentValue={50} agentValue={50} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByDisplayValue("50")).toBeInTheDocument();
  });

  it("shows dirty dot when changed", () => {
    render(<NumberWidget path="a.budget" currentValue={75} agentValue={50} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByTestId("dirty-dot")).toBeInTheDocument();
  });

  it("onEdit parses to number", () => {
    const onEdit = vi.fn();
    render(<NumberWidget path="a.budget" currentValue={50} agentValue={50} onEdit={onEdit} onReset={vi.fn()} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "75" } });
    expect(onEdit).toHaveBeenCalledWith("a.budget", 50, 75);
  });

  it("renders currency label when provided", () => {
    render(<NumberWidget path="a.budget" currentValue={50} agentValue={50} currencyLabel="$" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByText("$")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run NumberWidget test — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/widgets/NumberWidget.test.tsx
```

- [ ] **Step 3: Implement NumberWidget**

```tsx
// src/features/global-chat/preview/widgets/NumberWidget.tsx
"use client";

import { RotateCcwIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  path: string;
  currentValue: number;
  agentValue: number;
  min?: number;
  max?: number;
  step?: number;
  currencyLabel?: string;
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
}

export function NumberWidget({ path, currentValue, agentValue, min, max, step, currencyLabel, error, onEdit, onReset }: Props) {
  const dirty = currentValue !== agentValue;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        {currencyLabel ? (
          <span className="text-xs text-muted-foreground">{currencyLabel}</span>
        ) : null}
        <Input
          type="number"
          value={Number.isFinite(currentValue) ? currentValue : ""}
          min={min}
          max={max}
          step={step ?? 1}
          onChange={(e) => onEdit(path, currentValue, Number(e.target.value))}
          className={cn("h-8 text-sm w-32", error && "border-destructive")}
        />
        {dirty ? (
          <div data-testid="dirty-dot" className="h-2 w-2 rounded-full bg-yellow-500 shrink-0" />
        ) : null}
        {dirty ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Reset field"
            onClick={() => onReset(path)}
            className="h-6 w-6 shrink-0"
          >
            <RotateCcwIcon className="h-3 w-3" />
          </Button>
        ) : null}
      </div>
      {dirty ? (
        <div className="text-[10px] text-muted-foreground">
          Agent suggested: <span className="font-mono">{agentValue}</span>
        </div>
      ) : null}
      {error ? <div className="text-xs text-destructive">{error}</div> : null}
    </div>
  );
}
```

- [ ] **Step 4: Run NumberWidget test — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/widgets/NumberWidget.test.tsx
```

- [ ] **Step 5: Write failing tests for ToggleWidget**

```tsx
// src/features/global-chat/preview/widgets/ToggleWidget.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ToggleWidget } from "./ToggleWidget";

describe("ToggleWidget", () => {
  it("renders current label (ACTIVE)", () => {
    render(<ToggleWidget path="a.status" currentValue="ACTIVE" agentValue="ACTIVE" labels={{ on: "ACTIVE", off: "PAUSED" }} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("toggles on click (ACTIVE → PAUSED)", () => {
    const onEdit = vi.fn();
    render(<ToggleWidget path="a.status" currentValue="ACTIVE" agentValue="ACTIVE" labels={{ on: "ACTIVE", off: "PAUSED" }} onEdit={onEdit} onReset={vi.fn()} />);
    fireEvent.click(screen.getByRole("switch"));
    expect(onEdit).toHaveBeenCalledWith("a.status", "ACTIVE", "PAUSED");
  });

  it("shows dirty dot when changed", () => {
    render(<ToggleWidget path="a.status" currentValue="PAUSED" agentValue="ACTIVE" labels={{ on: "ACTIVE", off: "PAUSED" }} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByTestId("dirty-dot")).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run ToggleWidget test — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/widgets/ToggleWidget.test.tsx
```

- [ ] **Step 7: Implement ToggleWidget**

```tsx
// src/features/global-chat/preview/widgets/ToggleWidget.tsx
"use client";

import { RotateCcwIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

interface Props {
  path: string;
  currentValue: string;
  agentValue: string;
  labels: { on: string; off: string };
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
}

export function ToggleWidget({ path, currentValue, agentValue, labels, error, onEdit, onReset }: Props) {
  const checked = currentValue === labels.on;
  const dirty = currentValue !== agentValue;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <Switch
          checked={checked}
          onCheckedChange={(c) => onEdit(path, currentValue, c ? labels.on : labels.off)}
        />
        <span className="text-sm font-medium">{currentValue}</span>
        {dirty ? (
          <div data-testid="dirty-dot" className="h-2 w-2 rounded-full bg-yellow-500 shrink-0" />
        ) : null}
        {dirty ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Reset field"
            onClick={() => onReset(path)}
            className="h-6 w-6 shrink-0"
          >
            <RotateCcwIcon className="h-3 w-3" />
          </Button>
        ) : null}
      </div>
      {error ? <div className="text-xs text-destructive">{error}</div> : null}
    </div>
  );
}
```

- [ ] **Step 8: Run ToggleWidget test — expect PASS (3 tests)**

```bash
npm run test -- src/features/global-chat/preview/widgets/ToggleWidget.test.tsx
```

- [ ] **Step 9: Commit**

```bash
git add src/features/global-chat/preview/widgets/NumberWidget.tsx src/features/global-chat/preview/widgets/NumberWidget.test.tsx src/features/global-chat/preview/widgets/ToggleWidget.tsx src/features/global-chat/preview/widgets/ToggleWidget.test.tsx
git commit -m "feat(preview): add NumberWidget + ToggleWidget"
```

---

## Task 9: LockedDisplayWidget

**Files:**
- Create: `src/features/global-chat/preview/widgets/LockedDisplayWidget.tsx`
- Test: `src/features/global-chat/preview/widgets/LockedDisplayWidget.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/widgets/LockedDisplayWidget.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LockedDisplayWidget } from "./LockedDisplayWidget";

describe("LockedDisplayWidget", () => {
  it("renders current display value + lock icon", () => {
    render(<LockedDisplayWidget path="a.objective" display="APP_INSTALLS" lockReason="structural_field" onClick={vi.fn()} />);
    expect(screen.getByText("APP_INSTALLS")).toBeInTheDocument();
    expect(screen.getByTestId("lock-icon")).toBeInTheDocument();
  });

  it("click fires onClick (A3 will wire structural dialog)", () => {
    const onClick = vi.fn();
    render(<LockedDisplayWidget path="a.objective" display="APP_INSTALLS" lockReason="structural_field" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledWith("a.objective");
  });

  it("renders lock reason tooltip label (structural)", () => {
    render(<LockedDisplayWidget path="a.objective" display="APP_INSTALLS" lockReason="structural_field" onClick={vi.fn()} />);
    expect(screen.getByTitle(/structural/i)).toBeInTheDocument();
  });

  it("renders lock reason tooltip label (preserve)", () => {
    render(<LockedDisplayWidget path="a.bidding" display="LOWEST_COST" lockReason="preserve_pattern" onClick={vi.fn()} />);
    expect(screen.getByTitle(/preserve/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/widgets/LockedDisplayWidget.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/widgets/LockedDisplayWidget.tsx
"use client";

import { LockIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  path: string;
  display: string;
  lockReason: "structural_field" | "preserve_pattern" | "legacy_readonly";
  onClick: (path: string) => void;
}

const LOCK_LABEL: Record<Props["lockReason"], string> = {
  structural_field: "Structural — re-preview to change",
  preserve_pattern: "Preserved pattern — re-preview to change",
  legacy_readonly: "Legacy read-only",
};

export function LockedDisplayWidget({ path, display, lockReason, onClick }: Props) {
  const isStructural = lockReason === "structural_field";
  return (
    <button
      type="button"
      onClick={() => onClick(path)}
      disabled={!isStructural}
      title={LOCK_LABEL[lockReason]}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm font-mono text-muted-foreground",
        isStructural && "hover:border-primary hover:text-foreground cursor-pointer",
        !isStructural && "cursor-not-allowed bg-muted/30",
      )}
    >
      <span>{display}</span>
      <LockIcon data-testid="lock-icon" className="h-3 w-3" />
    </button>
  );
}
```

- [ ] **Step 4: Run — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/widgets/LockedDisplayWidget.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/widgets/LockedDisplayWidget.tsx src/features/global-chat/preview/widgets/LockedDisplayWidget.test.tsx
git commit -m "feat(preview): add LockedDisplayWidget for blacklist fields"
```

---

## Task 10: FieldWidgetRenderer dispatcher

**Files:**
- Create: `src/features/global-chat/preview/widgets/FieldWidgetRenderer.tsx`
- Test: `src/features/global-chat/preview/widgets/FieldWidgetRenderer.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/widgets/FieldWidgetRenderer.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { FieldWidgetRenderer } from "./FieldWidgetRenderer";
import type { EditableFieldSpec } from "../../global-chat-contract";

function spec(overrides: Partial<EditableFieldSpec>): EditableFieldSpec {
  return {
    edit_widget: "text",
    current_value: "",
    agent_suggested_value: "",
    ...overrides,
  };
}

describe("FieldWidgetRenderer", () => {
  it("dispatches to TextWidget for edit_widget=text", () => {
    render(
      <FieldWidgetRenderer
        path="a.name"
        spec={spec({ edit_widget: "text", current_value: "name-x", agent_suggested_value: "name-x" })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("dispatches to NumberWidget for edit_widget=number", () => {
    render(
      <FieldWidgetRenderer
        path="a.budget"
        spec={spec({ edit_widget: "number", current_value: 50, agent_suggested_value: 50 })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByRole("spinbutton")).toBeInTheDocument();
  });

  it("dispatches to ToggleWidget for edit_widget=toggle", () => {
    render(
      <FieldWidgetRenderer
        path="a.status"
        spec={spec({
          edit_widget: "toggle",
          current_value: "ACTIVE",
          agent_suggested_value: "ACTIVE",
          toggle_labels: { on: "ACTIVE", off: "PAUSED" },
        })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("dispatches to LockedDisplayWidget for edit_widget=locked_display", () => {
    render(
      <FieldWidgetRenderer
        path="a.objective"
        spec={spec({
          edit_widget: "locked_display",
          current_value: "APP_INSTALLS",
          agent_suggested_value: "APP_INSTALLS",
          lock_reason: "structural_field",
          locked_display_current: "APP_INSTALLS",
        })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByTestId("lock-icon")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/widgets/FieldWidgetRenderer.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/widgets/FieldWidgetRenderer.tsx
"use client";

import { TextWidget } from "./TextWidget";
import { NumberWidget } from "./NumberWidget";
import { ToggleWidget } from "./ToggleWidget";
import { LockedDisplayWidget } from "./LockedDisplayWidget";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";

interface Props {
  path: FieldPath;
  spec: EditableFieldSpec;
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
  onLockedClick: (path: string) => void;
}

export function FieldWidgetRenderer({ path, spec, error, onEdit, onReset, onLockedClick }: Props) {
  switch (spec.edit_widget) {
    case "text":
      return (
        <TextWidget
          path={path}
          currentValue={String(spec.current_value ?? "")}
          agentValue={String(spec.agent_suggested_value ?? "")}
          maxLength={spec.text_max_length}
          error={error}
          onEdit={onEdit}
          onReset={onReset}
        />
      );
    case "number":
      return (
        <NumberWidget
          path={path}
          currentValue={Number(spec.current_value ?? 0)}
          agentValue={Number(spec.agent_suggested_value ?? 0)}
          min={spec.number_min}
          max={spec.number_max}
          step={spec.number_step}
          error={error}
          onEdit={onEdit}
          onReset={onReset}
        />
      );
    case "toggle":
      return (
        <ToggleWidget
          path={path}
          currentValue={String(spec.current_value ?? "")}
          agentValue={String(spec.agent_suggested_value ?? "")}
          labels={spec.toggle_labels ?? { on: "ACTIVE", off: "PAUSED" }}
          error={error}
          onEdit={onEdit}
          onReset={onReset}
        />
      );
    case "locked_display":
      return (
        <LockedDisplayWidget
          path={path}
          display={spec.locked_display_current ?? String(spec.current_value ?? "")}
          lockReason={spec.lock_reason ?? "legacy_readonly"}
          onClick={onLockedClick}
        />
      );
  }
}
```

- [ ] **Step 4: Run — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/widgets/FieldWidgetRenderer.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/widgets/FieldWidgetRenderer.tsx src/features/global-chat/preview/widgets/FieldWidgetRenderer.test.tsx
git commit -m "feat(preview): add FieldWidgetRenderer dispatcher by edit_widget"
```

---

## Task 11: ArtifactFrame shell

**Files:**
- Create: `src/features/global-chat/preview/shared/ArtifactFrame.tsx`
- Test: `src/features/global-chat/preview/shared/ArtifactFrame.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/shared/ArtifactFrame.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ArtifactFrame } from "./ArtifactFrame";

describe("ArtifactFrame", () => {
  it("renders title + state + revision + body", () => {
    render(
      <ArtifactFrame
        title="EDIT PREVIEW"
        state="proposed"
        revision={2}
        previewId="cmpm_abc123"
      >
        <div>body content</div>
      </ArtifactFrame>,
    );
    expect(screen.getByText("EDIT PREVIEW")).toBeInTheDocument();
    expect(screen.getByText(/proposed/)).toBeInTheDocument();
    expect(screen.getByText(/rev 2/)).toBeInTheDocument();
    expect(screen.getByText(/cmpm_abc123/)).toBeInTheDocument();
    expect(screen.getByText("body content")).toBeInTheDocument();
  });

  it("renders parent preview link when provided", () => {
    render(
      <ArtifactFrame
        title="CREATE PREVIEW"
        state="proposed"
        revision={0}
        previewId="cmp_x2"
        parentPreviewId="cmp_x1"
      >
        <div>body</div>
      </ArtifactFrame>,
    );
    expect(screen.getByText(/cmp_x1/)).toBeInTheDocument();
  });

  it("renders agent intent slot when provided", () => {
    render(
      <ArtifactFrame
        title="EDIT PREVIEW"
        state="proposed"
        revision={0}
        previewId="cmp"
        intentSlot={<div>intent here</div>}
      >
        <div>body</div>
      </ArtifactFrame>,
    );
    expect(screen.getByText("intent here")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/shared/ArtifactFrame.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/shared/ArtifactFrame.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import type { PreviewState } from "../../global-chat-contract";

interface Props {
  title: string;
  state: PreviewState;
  revision: number;
  previewId: string;
  parentPreviewId?: string | null;
  intentSlot?: React.ReactNode;
  errorSlot?: React.ReactNode;
  children: React.ReactNode;
}

const STATE_LABEL: Record<PreviewState, string> = {
  proposed: "proposed",
  editing: "editing…",
  validated: "validated",
  locked: "locked",
};

const STATE_TONE: Record<PreviewState, string> = {
  proposed: "",
  editing: "bg-yellow-500/20 text-yellow-700",
  validated: "bg-green-500/20 text-green-700",
  locked: "bg-muted text-muted-foreground",
};

export function ArtifactFrame({ title, state, revision, previewId, parentPreviewId, intentSlot, errorSlot, children }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="border-b px-3 py-2 space-y-2 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-xs font-semibold uppercase tracking-[0.15em]">{title}</div>
          <Badge variant="outline" className={STATE_TONE[state]}>{STATE_LABEL[state]}</Badge>
          <span className="text-[10px] text-muted-foreground">rev {revision}</span>
          <span className="text-[10px] font-mono text-muted-foreground">{previewId}</span>
          {parentPreviewId ? (
            <span className="text-[10px] text-muted-foreground">
              parent: <span className="font-mono">{parentPreviewId}</span>
            </span>
          ) : null}
        </div>
        {intentSlot}
        {errorSlot}
      </div>
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run — expect PASS (3 tests)**

```bash
npm run test -- src/features/global-chat/preview/shared/ArtifactFrame.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/shared/ArtifactFrame.tsx src/features/global-chat/preview/shared/ArtifactFrame.test.tsx
git commit -m "feat(preview): add ArtifactFrame shell (header + intent slot + body)"
```

---

## Task 12: composer-field-registry (static data)

**Files:**
- Create: `src/features/global-chat/preview/composer-field-registry.ts`
- Test: `src/features/global-chat/preview/composer-field-registry.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// src/features/global-chat/preview/composer-field-registry.test.ts
import { describe, it, expect } from "vitest";
import { COMPOSER_OBJECTIVES, COMPOSER_OPTIMIZATION_GOALS, COMPOSER_STATUS } from "./composer-field-registry";

describe("composer-field-registry", () => {
  it("objectives include FB-mapped values", () => {
    expect(COMPOSER_OBJECTIVES.map((o) => o.value)).toContain("OUTCOME_APP_PROMOTION");
    expect(COMPOSER_OBJECTIVES.map((o) => o.value)).toContain("APP_INSTALLS");
  });

  it("optimization goals include canonical FB values", () => {
    expect(COMPOSER_OPTIMIZATION_GOALS.map((o) => o.value)).toEqual(
      expect.arrayContaining(["APP_INSTALLS", "OFFSITE_CONVERSIONS", "VALUE"]),
    );
  });

  it("status is ACTIVE/PAUSED", () => {
    expect(COMPOSER_STATUS).toEqual(["ACTIVE", "PAUSED"]);
  });

  it("all objective options have non-empty label", () => {
    for (const o of COMPOSER_OBJECTIVES) {
      expect(o.label.length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/composer-field-registry.test.ts
```

- [ ] **Step 3: Implement (mirror tool-mode enums from `src/components/layout/pages/campaign-creator/home.tsx` lines 960-1000)**

```ts
// src/features/global-chat/preview/composer-field-registry.ts

// Mirrors enum values used by the tool-mode campaign-creator
// (home.tsx lines 960-1000) to keep FE payloads aligned with BE
// expectations. Do NOT import from the tool-mode component — just
// duplicate the string constants here so composer can stand alone.

export type SelectOption<T extends string = string> = { value: T; label: string };

export const COMPOSER_OBJECTIVES: ReadonlyArray<SelectOption> = [
  { value: "OUTCOME_APP_PROMOTION", label: "App Promotion (OAP)" },
  { value: "APP_INSTALLS", label: "App Installs (legacy)" },
];

export const COMPOSER_OPTIMIZATION_GOALS: ReadonlyArray<SelectOption> = [
  { value: "APP_INSTALLS", label: "App installs" },
  { value: "OFFSITE_CONVERSIONS", label: "Offsite conversions (AEO)" },
  { value: "VALUE", label: "Value (VO)" },
];

export const COMPOSER_STATUS: ReadonlyArray<"ACTIVE" | "PAUSED"> = ["ACTIVE", "PAUSED"];

export const COMPOSER_DEFAULT = {
  objective: "OUTCOME_APP_PROMOTION",
  optimization_goal: "APP_INSTALLS",
  status: "ACTIVE",
  daily_budget: 50,
} as const;
```

- [ ] **Step 4: Run — expect PASS (4 tests)**

```bash
npm run test -- src/features/global-chat/preview/composer-field-registry.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/composer-field-registry.ts src/features/global-chat/preview/composer-field-registry.test.ts
git commit -m "feat(preview): add composer-field-registry (enum constants mirrored from tool-mode)"
```

---

## Task 13: ComposerForm

**Files:**
- Create: `src/features/global-chat/preview/ComposerForm.tsx`
- Test: `src/features/global-chat/preview/ComposerForm.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// src/features/global-chat/preview/ComposerForm.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComposerForm } from "./ComposerForm";

const sampleGames = [{ id: "103", name: "Hay Day" }];
const sampleCountries = [{ code: "US", name: "United States" }, { code: "UK", name: "United Kingdom" }];
const sampleAudiences = [{ id: "aud_1", name: "lookalike_1pct" }];
const sampleCreatives = [{ code: "pack_winter_2026", name: "Winter 2026" }];

describe("ComposerForm", () => {
  it("renders 8 essential fields", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/objective/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/daily budget/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/saved audience/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/creative pack/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("Build preview is disabled when required fields empty", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });

  it("submit fires onSubmit with collected payload when filled", () => {
    const onSubmit = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/creative pack/i), { target: { value: "pack_winter_2026" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    const btn = screen.getByRole("button", { name: /build preview/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      game: "103",
      market: "US",
      daily_budget: 100,
      audience_id: "aud_1",
      creative_ref: "pack_winter_2026",
      source: "composer_form",
    }));
  });

  it("Cancel button calls onCancel", () => {
    const onCancel = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("submit disabled while submitting", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        submitting
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /building/i })).toBeDisabled();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/features/global-chat/preview/ComposerForm.test.tsx
```

- [ ] **Step 3: Implement**

```tsx
// src/features/global-chat/preview/ComposerForm.tsx
"use client";

import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  COMPOSER_OBJECTIVES,
  COMPOSER_OPTIMIZATION_GOALS,
  COMPOSER_DEFAULT,
} from "./composer-field-registry";

type Option<T extends string = string> = { value?: T; code?: T; id?: T; label?: string; name?: string };

interface Props {
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  creatives: Array<{ code: string; name: string }>;
  submitting?: boolean;
  onSubmit: (payload: ComposerPayload) => void;
  onCancel: () => void;
}

export type ComposerPayload = {
  game: string;
  market: string;
  objective: string;
  optimization_goal: string;
  daily_budget: number;
  audience_id: string;
  creative_ref: string;
  status: "ACTIVE" | "PAUSED";
  source: "composer_form";
};

export function ComposerForm({ games, countries, audiences, creatives, submitting, onSubmit, onCancel }: Props) {
  const [game, setGame] = useState("");
  const [market, setMarket] = useState("");
  const [objective, setObjective] = useState<string>(COMPOSER_DEFAULT.objective);
  const [optimizationGoal, setOptimizationGoal] = useState<string>(COMPOSER_DEFAULT.optimization_goal);
  const [dailyBudget, setDailyBudget] = useState<number>(COMPOSER_DEFAULT.daily_budget);
  const [audienceId, setAudienceId] = useState("");
  const [creativeRef, setCreativeRef] = useState("");
  const [active, setActive] = useState(true);

  const canSubmit = Boolean(game && market && audienceId && creativeRef && dailyBudget > 0);

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      game,
      market,
      objective,
      optimization_goal: optimizationGoal,
      daily_budget: dailyBudget,
      audience_id: audienceId,
      creative_ref: creativeRef,
      status: active ? "ACTIVE" : "PAUSED",
      source: "composer_form",
    });
  };

  return (
    <div className="p-4 space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Create campaign</div>

      <div className="space-y-2 text-xs">
        <div>
          <Label htmlFor="game">Game</Label>
          <select id="game" value={game} onChange={(e) => setGame(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select game…</option>
            {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="market">Market</Label>
          <select id="market" value={market} onChange={(e) => setMarket(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select market…</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="objective">Objective</Label>
          <select id="objective" value={objective} onChange={(e) => setObjective(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            {COMPOSER_OBJECTIVES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="optimization-goal">Optimization goal</Label>
          <select id="optimization-goal" value={optimizationGoal} onChange={(e) => setOptimizationGoal(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            {COMPOSER_OPTIMIZATION_GOALS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="daily-budget">Daily budget ($)</Label>
          <Input
            id="daily-budget"
            type="number"
            min={1}
            value={dailyBudget}
            onChange={(e) => setDailyBudget(Number(e.target.value))}
            className="h-8 text-sm"
          />
        </div>
        <div>
          <Label htmlFor="saved-audience">Saved audience</Label>
          <select id="saved-audience" value={audienceId} onChange={(e) => setAudienceId(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select audience…</option>
            {audiences.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="creative-pack">Creative pack</Label>
          <select id="creative-pack" value={creativeRef} onChange={(e) => setCreativeRef(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select creative…</option>
            {creatives.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Switch checked={active} onCheckedChange={setActive} />
          <span className="text-sm font-medium">{active ? "ACTIVE" : "PAUSED"}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={!canSubmit || submitting} className="flex-1">
          {submitting ? (
            <><Loader2Icon className="h-4 w-4 mr-2 animate-spin" />Building preview…</>
          ) : (
            "Build preview"
          )}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run — expect PASS (5 tests)**

```bash
npm run test -- src/features/global-chat/preview/ComposerForm.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/ComposerForm.tsx src/features/global-chat/preview/ComposerForm.test.tsx
git commit -m "feat(preview): add ComposerForm for CREATE direct path"
```

---

## Task 14: Rewrite PreviewConfirmButton for 4-state machine

**Files:**
- Modify: `src/features/global-chat/preview/shared/PreviewConfirmButton.tsx`

- [ ] **Step 1: Replace file contents**

```tsx
// src/features/global-chat/preview/shared/PreviewConfirmButton.tsx
"use client";

import { Button } from "@/components/ui/button";
import { CheckIcon, LoaderIcon, AlertTriangleIcon } from "lucide-react";
import type { PreviewState } from "../../global-chat-contract";

export type PreviewConfirmState =
  | "validating"
  | "ready"
  | "confirming"
  | "published"
  | "failed"
  | "blocked"
  | "expired";

interface Props {
  state: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
}

export function PreviewConfirmButton({ state, queueGroupId, approvalState, errorMessage, onConfirm, onRetry }: Props) {
  const approvalLabel = approvalState === "auto"
    ? "auto-approved"
    : approvalState === "approved"
      ? "approved"
      : approvalState === "rejected"
        ? "rejected"
        : "pending approval";
  switch (state) {
    case "validating":
      return (
        <Button disabled className="w-full">
          <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
          Validating…
        </Button>
      );
    case "ready":
      return (
        <Button onClick={onConfirm} className="w-full bg-primary">
          <CheckIcon className="h-4 w-4 mr-2" />
          Confirm & Publish
        </Button>
      );
    case "confirming":
      return (
        <Button disabled className="w-full">
          <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
          Confirming…
        </Button>
      );
    case "published":
      return (
        <div className="rounded-md border border-green-500/50 bg-green-500/10 p-3 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <CheckIcon className="h-4 w-4 text-green-600" />
            Published
          </div>
          {queueGroupId ? (
            <div className="mt-1 text-xs text-muted-foreground">
              Queue group <code className="font-mono">#{queueGroupId}</code> ({approvalLabel})
            </div>
          ) : null}
        </div>
      );
    case "failed":
      return (
        <div className="space-y-2">
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-destructive">
              <AlertTriangleIcon className="h-4 w-4" />
              Publish failed
            </div>
            {errorMessage ? (
              <div className="mt-1 text-xs text-muted-foreground">{errorMessage}</div>
            ) : null}
          </div>
          {onRetry ? <Button variant="outline" onClick={onRetry} className="w-full">Retry</Button> : null}
        </div>
      );
    case "blocked":
      return (
        <Button disabled variant="destructive" className="w-full">
          Resolve blockers to publish
        </Button>
      );
    case "expired":
      return (
        <Button disabled variant="secondary" className="w-full">
          Preview expired — rebuild required
        </Button>
      );
  }
}

export function statefromPreviewState(previewState: PreviewState): PreviewConfirmState {
  if (previewState === "locked") return "published";
  if (previewState === "editing") return "validating";
  if (previewState === "proposed") return "ready";
  return "ready";
}
```

- [ ] **Step 2: Typecheck + existing tests pass**

```bash
npx tsc --noEmit
npm run test -- src/features/global-chat/shell/PreviewActionBar.test.tsx src/features/global-chat/shell/PublishConfirmModal.test.tsx
```
Expected: pass (existing action bar still consumes same API).

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/preview/shared/PreviewConfirmButton.tsx
git commit -m "refactor(preview): add statefromPreviewState helper to ConfirmButton"
```

---

## Task 15: Extend PreviewAuditFooter with revision + parent

**Files:**
- Modify: `src/features/global-chat/preview/shared/PreviewAuditFooter.tsx`

- [ ] **Step 1: Read existing file + add optional props**

```bash
cat src/features/global-chat/preview/shared/PreviewAuditFooter.tsx
```

Add `revision?: number` and `parentPreviewId?: string | null` props to the existing interface and render them in the footer row when present. Keep existing rendering untouched when props absent.

Concrete patch — add lines inside the existing footer element, after the fingerprint/TTL row:

```tsx
{typeof revision === "number" ? (
  <span className="ml-2 text-[10px] text-muted-foreground">rev {revision}</span>
) : null}
{parentPreviewId ? (
  <span className="ml-2 text-[10px] text-muted-foreground">
    parent: <code className="font-mono">{parentPreviewId}</code>
  </span>
) : null}
```

- [ ] **Step 2: Run typecheck + existing tests**

```bash
npx tsc --noEmit
npm run test
```
Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/preview/shared/PreviewAuditFooter.tsx
git commit -m "feat(preview): PreviewAuditFooter shows revision + parent_preview_id"
```

---

## Task 16: Rewrite ChatPreviewCreate (both paths)

**Files:**
- Modify: `src/features/global-chat/preview/ChatPreviewCreate.tsx`

- [ ] **Step 1: Replace file with v2 orchestrator + v1 fallback**

```tsx
// src/features/global-chat/preview/ChatPreviewCreate.tsx
"use client";

import { useState } from "react";
import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { AgentIntentHeader } from "./shared/AgentIntentHeader";
import { AgentIntentGate } from "./shared/AgentIntentGate";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { FieldWidgetRenderer } from "./widgets/FieldWidgetRenderer";
import { usePreviewState } from "./state/use-preview-state";
import { isV2Artifact } from "../global-chat-contract";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  lastAssistantMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewCreate(props: Props) {
  const { bundle } = props;
  if (!bundle) {
    return <div className="p-4 text-sm text-muted-foreground">Waiting for preview artifacts…</div>;
  }
  if (!isV2Artifact(bundle)) {
    return <V1Fallback {...props} />;
  }
  return <V2Create {...props} bundle={bundle} />;
}

function V2Create({ bundle, confirmState, queueGroupId, approvalState, errorMessage, workspaceAssets, onConfirm, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const [intentConfirmed, setIntentConfirmed] = useState(bundle.agent_intent?.source === "composer_form");
  const totals = bundle.riskSummary?.totals ?? { campaigns: 0, adsets: 0, ads: 0 };

  if (bundle.agent_intent && !intentConfirmed && bundle.agent_intent.source === "agent_brief_parse") {
    return (
      <ArtifactFrame
        title="CREATE PREVIEW — intent confirmation required"
        state={previewState.state}
        revision={previewState.revision}
        previewId={bundle.previewId}
        parentPreviewId={bundle.parent_preview_id ?? null}
      >
        <AgentIntentGate
          intent={bundle.agent_intent}
          totals={totals}
          onConfirm={() => setIntentConfirmed(true)}
          onRebuild={() => onRebuild?.()}
        />
      </ArtifactFrame>
    );
  }

  return (
    <ArtifactFrame
      title="CREATE PREVIEW · Workspace"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      intentSlot={bundle.agent_intent ? <AgentIntentHeader intent={bundle.agent_intent} /> : null}
    >
      <div className="p-3 space-y-3">
        {bundle.editable_fields ? (
          <div className="space-y-2">
            {Object.entries(bundle.editable_fields).map(([path, spec]) => (
              <div key={path}>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                <FieldWidgetRenderer
                  path={path}
                  spec={spec}
                  error={previewState.fieldErrors[path]}
                  onEdit={previewState.editField}
                  onReset={previewState.resetField}
                  onLockedClick={() => {/* A3 wires StructuralChangeDialog */}}
                />
              </div>
            ))}
          </div>
        ) : null}

        <PreviewCreativePreview
          assetRefs={[]}
          workspaceAssets={workspaceAssets}
          blockedReasons={bundle.riskSummary?.blocked_reasons}
        />

        <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />

        <PreviewAuditFooter
          previewId={bundle.previewId}
          ttlSeconds={1800}
          fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
          revision={previewState.revision}
          parentPreviewId={bundle.parent_preview_id ?? null}
          onRebuild={onRebuild}
        />

        <PreviewConfirmButton
          state={confirmState}
          queueGroupId={queueGroupId}
          approvalState={approvalState}
          errorMessage={errorMessage}
          onConfirm={onConfirm}
          onRetry={onRebuild}
        />
      </div>
    </ArtifactFrame>
  );
}

function V1Fallback(props: Props) {
  // Preserve previous v1 rendering path (agent_interpretation + creative preview + confirm).
  const { bundle, confirmState, queueGroupId, approvalState, errorMessage, workspaceAssets, lastAssistantMessage, onConfirm, onRebuild } = props;
  if (!bundle) return null;
  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Agent interpretation</div>
        <p className="text-sm whitespace-pre-wrap">{lastAssistantMessage ?? "No interpretation."}</p>
      </section>
      <PreviewCreativePreview assetRefs={[]} workspaceAssets={workspaceAssets} blockedReasons={bundle.riskSummary?.blocked_reasons} />
      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
      <PreviewAuditFooter previewId={bundle.previewId} ttlSeconds={1800} fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint} onRebuild={onRebuild} />
      <PreviewConfirmButton state={confirmState} queueGroupId={queueGroupId} approvalState={approvalState} errorMessage={errorMessage} onConfirm={onConfirm} onRetry={onRebuild} />
    </div>
  );
}
```

- [ ] **Step 2: Run typecheck + all preview tests**

```bash
npx tsc --noEmit
npm run test -- src/features/global-chat/preview/
```
Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/preview/ChatPreviewCreate.tsx
git commit -m "refactor(preview): rewrite ChatPreviewCreate for v2 paradigm (intent gate + workspace + v1 fallback)"
```

---

## Task 17: Rewrite ChatPreviewEdit (diff render)

**Files:**
- Modify: `src/features/global-chat/preview/ChatPreviewEdit.tsx`

- [ ] **Step 1: Replace file**

```tsx
// src/features/global-chat/preview/ChatPreviewEdit.tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { AgentIntentHeader } from "./shared/AgentIntentHeader";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { DiffDisplay } from "./shared/DiffDisplay";
import { FieldWidgetRenderer } from "./widgets/FieldWidgetRenderer";
import { usePreviewState } from "./state/use-preview-state";
import { isV2Artifact } from "../global-chat-contract";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewEdit(props: Props) {
  const { bundle } = props;
  if (!bundle) return <div className="p-4 text-sm text-muted-foreground">Waiting…</div>;
  if (!isV2Artifact(bundle)) return <V1Fallback {...props} />;
  return <V2Edit {...props} bundle={bundle} />;
}

function V2Edit({ bundle, confirmState, queueGroupId, approvalState, errorMessage, onConfirm, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const changed = bundle.campaignDiff?.data.changed_fields ?? [];

  return (
    <ArtifactFrame
      title="EDIT PREVIEW · Workspace"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      intentSlot={bundle.agent_intent ? <AgentIntentHeader intent={bundle.agent_intent} /> : null}
    >
      <div className="p-3 space-y-3">
        {bundle.editable_fields ? (
          <div className="space-y-2">
            {Object.entries(bundle.editable_fields).map(([path, spec]) => {
              const isChanged = changed.includes(path);
              return (
                <div key={path} className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                  {isChanged ? (
                    <DiffDisplay
                      before={String(spec.agent_suggested_value ?? "")}
                      after={String(spec.current_value ?? "")}
                    />
                  ) : (
                    <FieldWidgetRenderer
                      path={path}
                      spec={spec}
                      error={previewState.fieldErrors[path]}
                      onEdit={previewState.editField}
                      onReset={previewState.resetField}
                      onLockedClick={() => {/* A3 */}}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />

        <PreviewAuditFooter
          previewId={bundle.previewId}
          ttlSeconds={1800}
          fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
          revision={previewState.revision}
          parentPreviewId={bundle.parent_preview_id ?? null}
          onRebuild={onRebuild}
        />

        <PreviewConfirmButton
          state={confirmState}
          queueGroupId={queueGroupId}
          approvalState={approvalState}
          errorMessage={errorMessage}
          onConfirm={onConfirm}
          onRetry={onRebuild}
        />
      </div>
    </ArtifactFrame>
  );
}

function V1Fallback({ bundle, confirmState, queueGroupId, approvalState, errorMessage, onConfirm, onRebuild }: Props) {
  if (!bundle) return null;
  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
      <PreviewAuditFooter previewId={bundle.previewId} ttlSeconds={1800} fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint} onRebuild={onRebuild} />
      <PreviewConfirmButton state={confirmState} queueGroupId={queueGroupId} approvalState={approvalState} errorMessage={errorMessage} onConfirm={onConfirm} onRetry={onRebuild} />
    </div>
  );
}
```

- [ ] **Step 2: Typecheck + tests**

```bash
npx tsc --noEmit
npm run test -- src/features/global-chat/preview/
```
Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/preview/ChatPreviewEdit.tsx
git commit -m "refactor(preview): rewrite ChatPreviewEdit with diff render + widgets"
```

---

## Task 18: Rewrite ChatPreviewDuplicate (3-tier split)

**Files:**
- Modify: `src/features/global-chat/preview/ChatPreviewDuplicate.tsx`

- [ ] **Step 1: Replace file**

```tsx
// src/features/global-chat/preview/ChatPreviewDuplicate.tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { AgentIntentHeader } from "./shared/AgentIntentHeader";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { FieldWidgetRenderer } from "./widgets/FieldWidgetRenderer";
import { usePreviewState } from "./state/use-preview-state";
import { isV2Artifact } from "../global-chat-contract";
import type { CampaignManagePreviewPayload, EditableFieldSpec } from "../global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

function tierOf(spec: EditableFieldSpec): "preserved" | "adapted" | "structural" {
  if (spec.lock_reason === "preserve_pattern") return "preserved";
  if (spec.lock_reason === "structural_field") return "structural";
  return "adapted";
}

export function ChatPreviewDuplicate(props: Props) {
  const { bundle } = props;
  if (!bundle) return <div className="p-4 text-sm text-muted-foreground">Waiting…</div>;
  if (!isV2Artifact(bundle)) return <V1Fallback {...props} />;
  return <V2Duplicate {...props} bundle={bundle} />;
}

function V2Duplicate({ bundle, confirmState, queueGroupId, approvalState, errorMessage, onConfirm, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const fields = Object.entries(bundle.editable_fields ?? {});
  const groups = {
    preserved: fields.filter(([, s]) => tierOf(s) === "preserved"),
    adapted: fields.filter(([, s]) => tierOf(s) === "adapted"),
    structural: fields.filter(([, s]) => tierOf(s) === "structural"),
  };
  const ambiguities = bundle.agent_intent?.ambiguities ?? [];

  return (
    <ArtifactFrame
      title="DUPLICATE PREVIEW · Workspace"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      intentSlot={bundle.agent_intent ? <AgentIntentHeader intent={bundle.agent_intent} /> : null}
    >
      <div className="p-3 space-y-4">
        {groups.preserved.length > 0 ? (
          <section className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">✓ Preserved (pattern — read-only)</div>
            <ul className="text-sm space-y-1 font-mono">
              {groups.preserved.map(([path, spec]) => (
                <li key={path}>
                  <span className="text-muted-foreground">{path}: </span>
                  <span>{String(spec.current_value)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {groups.adapted.length > 0 ? (
          <section className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">↔ Adapted (inline editable)</div>
            <div className="space-y-2">
              {groups.adapted.map(([path, spec]) => (
                <div key={path}>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                  <FieldWidgetRenderer
                    path={path}
                    spec={spec}
                    error={previewState.fieldErrors[path]}
                    onEdit={previewState.editField}
                    onReset={previewState.resetField}
                    onLockedClick={() => {/* A3 */}}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {groups.structural.length > 0 ? (
          <section className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">🔒 Structural (adapted — re-preview to change)</div>
            <div className="space-y-2">
              {groups.structural.map(([path, spec]) => (
                <div key={path}>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                  <FieldWidgetRenderer
                    path={path}
                    spec={spec}
                    onEdit={previewState.editField}
                    onReset={previewState.resetField}
                    onLockedClick={() => {/* A3 */}}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {ambiguities.length > 0 ? (
          <section className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-yellow-700">⚠ Needs decision (agent không tự quyết)</div>
            <ul className="text-sm space-y-1">
              {ambiguities.map((a, i) => (
                <li key={i}>
                  <span className="font-mono text-xs">{a.field}</span>: {a.question}
                </li>
              ))}
            </ul>
            <div className="text-[10px] text-muted-foreground">Override via chat.</div>
          </section>
        ) : null}

        <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
        <PreviewAuditFooter
          previewId={bundle.previewId}
          ttlSeconds={1800}
          fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
          revision={previewState.revision}
          parentPreviewId={bundle.parent_preview_id ?? null}
          onRebuild={onRebuild}
        />
        <PreviewConfirmButton
          state={confirmState}
          queueGroupId={queueGroupId}
          approvalState={approvalState}
          errorMessage={errorMessage}
          onConfirm={onConfirm}
          onRetry={onRebuild}
        />
      </div>
    </ArtifactFrame>
  );
}

function V1Fallback({ bundle, confirmState, queueGroupId, approvalState, errorMessage, onConfirm, onRebuild }: Props) {
  if (!bundle) return null;
  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
      <PreviewAuditFooter previewId={bundle.previewId} ttlSeconds={1800} fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint} onRebuild={onRebuild} />
      <PreviewConfirmButton state={confirmState} queueGroupId={queueGroupId} approvalState={approvalState} errorMessage={errorMessage} onConfirm={onConfirm} onRetry={onRebuild} />
    </div>
  );
}
```

- [ ] **Step 2: Typecheck + tests**

```bash
npx tsc --noEmit
npm run test -- src/features/global-chat/preview/
```
Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/preview/ChatPreviewDuplicate.tsx
git commit -m "refactor(preview): rewrite ChatPreviewDuplicate with 3-tier split + needs-decision"
```

---

## Task 19: ChatPreviewPane composer mode + artifact_kind dispatch

**Files:**
- Modify: `src/features/global-chat/shell/ChatPreviewPane.tsx`

- [ ] **Step 1: Add composer state + wire**

Read the existing `ChatPreviewPane.tsx` and modify as follows:

1. Add prop `composerOpen: boolean`, `onComposerClose: () => void`, `onComposerSubmit: (payload: ComposerPayload) => void`, `composerSubmitting: boolean`, `games`, `countries`, `audiences`, `creatives`.
2. When `composerOpen && bundle === null` (no artifact yet) → render `<ComposerForm>` in place of the empty-state placeholder.
3. Otherwise keep existing variant dispatch.

Full replacement body:

```tsx
"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChatPreviewEdit } from "../preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "../preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "../preview/ChatPreviewCreate";
import { ComposerForm, type ComposerPayload } from "../preview/ComposerForm";
import { PreviewActionBar } from "./PreviewActionBar";
import { PublishConfirmModal } from "./PublishConfirmModal";
import { EMPTY_WORKSPACE_ASSETS, type WorkspaceAssets } from "../preview/shared/preview-types";
import { RED_REASONS } from "../preview/shared/risk-severity";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  isConfirming: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  lastAssistantMessage?: string;
  workspaceAssets?: WorkspaceAssets;
  composerOpen: boolean;
  composerSubmitting: boolean;
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  creatives: Array<{ code: string; name: string }>;
  onComposerSubmit: (payload: ComposerPayload) => void;
  onComposerClose: () => void;
  onConfirm: (previewId: string) => void;
  onRebuild: () => void;
  onDiscard: () => void;
}

function deriveConfirmState(
  bundle: CampaignManagePreviewPayload | null,
  isConfirming: boolean,
  errorMessage: string | undefined,
  queueGroupId: number | undefined,
): PreviewConfirmState {
  if (queueGroupId !== undefined) return "published";
  if (errorMessage) return "failed";
  if (isConfirming) return "confirming";
  if (!bundle) return "validating";
  const reasons = bundle.riskSummary?.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  if (!bundle.riskSummary || !bundle.campaignDiff || !bundle.executionPlan) return "validating";
  return "ready";
}

export function ChatPreviewPane({
  bundle, isConfirming, confirmErrorMessage, queueGroupId,
  lastAssistantMessage, workspaceAssets = EMPTY_WORKSPACE_ASSETS,
  composerOpen, composerSubmitting, games, countries, audiences, creatives,
  onComposerSubmit, onComposerClose, onConfirm, onRebuild, onDiscard,
}: Props) {
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const action = bundle?.executionPlan?.data.action ?? bundle?.artifact_kind;
  const confirmState = deriveConfirmState(bundle, isConfirming, confirmErrorMessage, queueGroupId);

  const handleCopy = () => {
    if (!bundle) return;
    navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
    toast.success("Đã copy artifact JSON");
  };

  const handlePublishConfirm = () => {
    if (bundle?.previewId) onConfirm(bundle.previewId);
    setPublishModalOpen(false);
  };

  const variantNode = useMemo(() => {
    if (composerOpen && !bundle) {
      return (
        <ComposerForm
          games={games}
          countries={countries}
          audiences={audiences}
          creatives={creatives}
          submitting={composerSubmitting}
          onSubmit={onComposerSubmit}
          onCancel={onComposerClose}
        />
      );
    }
    if (!bundle) {
      return (
        <div className="flex h-full items-center justify-center">
          <div className="max-w-sm space-y-3 text-center">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Preview</div>
            <div className="text-lg font-semibold">📋 Preview sẽ hiện ở đây</div>
            <p className="text-sm text-muted-foreground">
              Gửi message đầu tiên để em draft artifact preview.
            </p>
          </div>
        </div>
      );
    }
    const sharedProps = {
      bundle,
      confirmState,
      queueGroupId,
      approvalState: bundle.queueResult?.approval_state,
      errorMessage: confirmErrorMessage,
      workspaceAssets,
      onConfirm: () => setPublishModalOpen(true),
      onRebuild,
      onRetry: onRebuild,
    };
    if (action === "edit" || bundle.artifact_kind === "edit_preview") return <ChatPreviewEdit {...sharedProps} />;
    if (action === "copy" || bundle.artifact_kind === "duplicate_preview") return <ChatPreviewDuplicate {...sharedProps} />;
    return <ChatPreviewCreate {...sharedProps} lastAssistantMessage={lastAssistantMessage} />;
  }, [bundle, action, confirmState, queueGroupId, confirmErrorMessage, workspaceAssets, lastAssistantMessage, onRebuild, composerOpen, games, countries, audiences, creatives, composerSubmitting, onComposerSubmit, onComposerClose]);

  return (
    <div className="flex flex-col h-full border-l bg-background/95">
      <div className="flex-1 overflow-hidden">{variantNode}</div>
      <div className="border-t p-3 shrink-0 space-y-2">
        <div className="text-[10px] text-muted-foreground">Readonly · Edit qua chat để agent rebuild version mới</div>
        <PreviewActionBar
          confirmState={confirmState}
          onCopy={handleCopy}
          onRebuild={onRebuild}
          onPublishClick={() => setPublishModalOpen(true)}
          onDiscard={onDiscard}
        />
      </div>
      <PublishConfirmModal
        bundle={bundle}
        open={publishModalOpen}
        onConfirm={handlePublishConfirm}
        onCancel={() => setPublishModalOpen(false)}
      />
    </div>
  );
}
```

- [ ] **Step 2: Typecheck + existing tests**

```bash
npx tsc --noEmit
npm run test
```
Expected: pass (may need to update ChatShell prop wiring in next tasks).

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ChatPreviewPane.tsx
git commit -m "refactor(ChatPreviewPane): add composer mode + artifact_kind dispatch fallback"
```

---

## Task 20: WelcomeState + ChatThread + ChatShell composer wiring

**Files:**
- Modify: `src/features/global-chat/shell/WelcomeState.tsx`
- Modify: `src/features/global-chat/shell/ChatThread.tsx`
- Modify: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 1: WelcomeState — route Create quick action separately**

Patch `WelcomeState.tsx`: add `onCreateComposer` prop that fires when the user clicks the "Create campaign" quick action. All other quick actions keep the existing `onPick` behavior.

```tsx
// WelcomeState.tsx props
interface Props {
  onPick: (template: string, cursorAt: string) => void;
  onCreateComposer?: () => void;
}
```

Inside the map, special-case `action.id === "create"`:

```tsx
onClick={() => {
  if (action.id === "create" && onCreateComposer) onCreateComposer();
  else onPick(action.template, action.cursorAt);
}}
```

- [ ] **Step 2: ChatThread — thread composer prop through**

Add `onCreateComposer?: () => void` to `ChatThread` props and pass it to `<WelcomeState onCreateComposer={onCreateComposer} />`.

- [ ] **Step 3: ChatShell — composer state + payload POST stub**

In `ChatShell.tsx`, add:

```tsx
const [composerOpen, setComposerOpen] = useState(false);
const [composerSubmitting, setComposerSubmitting] = useState(false);

const handleCreateComposer = () => {
  clearPreviewState();
  setComposerOpen(true);
};

const handleComposerSubmit = async (payload: ComposerPayload) => {
  setComposerSubmitting(true);
  try {
    // Stub A2: send payload as chat message so agent composes; A3 will replace
    // with direct POST to /api/v1/preview/composer.
    const lines = [
      "[composer:create]",
      `game=${payload.game} market=${payload.market}`,
      `objective=${payload.objective} optimization_goal=${payload.optimization_goal}`,
      `daily_budget=${payload.daily_budget} status=${payload.status}`,
      `audience_id=${payload.audience_id} creative_ref=${payload.creative_ref}`,
    ];
    await sendMessage(lines.join("\n"));
    setComposerOpen(false);
  } finally {
    setComposerSubmitting(false);
  }
};
```

Pass down to `<ChatThread onCreateComposer={handleCreateComposer} />` and `<ChatPreviewPane composerOpen={composerOpen} composerSubmitting={composerSubmitting} games={...} countries={...} audiences={...} creatives={...} onComposerSubmit={handleComposerSubmit} onComposerClose={() => setComposerOpen(false)} />`.

Source of option lists:
- `games` = `keys.games?.map((g) => ({ id: g.appNameID, name: g.appName })) ?? []`
- `countries` = `keys.countries?.map((c) => ({ code: c.code, name: c.name })) ?? []`
- `audiences` = `[]` (A2 stub, A3 will fetch catalog)
- `creatives` = the existing `recentAssets` inside `useGlobalChatMessages` hook. Re-use `keys.workspace?.manageAdAccounts` pattern; for A2 just use `[]` if not readily accessible inside ChatShell — the form still renders, just with an empty select.

- [ ] **Step 4: Typecheck + full test suite**

```bash
npx tsc --noEmit
npm run test
```
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/WelcomeState.tsx src/features/global-chat/shell/ChatThread.tsx src/features/global-chat/shell/ChatShell.tsx
git commit -m "feat(chat): wire composer — Welcome Create → ChatPreviewPane ComposerForm"
```

---

## Task 21: Feature flag gating in ChatPreview dispatcher

**Files:**
- Modify: `src/features/global-chat/ChatPreview.tsx` (if it exists as the outer dispatcher) OR skip if ChatPreviewPane already handles dispatch — in which case add the flag check inside `ChatPreviewPane`.

- [ ] **Step 1: Add feature flag check**

Add at the top of `ChatPreview.tsx` (or inside the preview variants):

```tsx
const V2_ENABLED = process.env.NEXT_PUBLIC_PREVIEW_V2_ENABLED === "true";
```

Each variant's V2 path is already guarded by `isV2Artifact(bundle)`. The flag adds a second gate: when `false`, treat artifacts as v1 even if the v2 fields are present.

Quick patch inside each variant's entry point:

```tsx
if (!V2_ENABLED || !isV2Artifact(bundle)) return <V1Fallback {...props} />;
```

Apply this change to `ChatPreviewCreate.tsx`, `ChatPreviewEdit.tsx`, `ChatPreviewDuplicate.tsx` — add the flag constant at the top of each file.

- [ ] **Step 2: Add default env entry**

Edit `.env.np.local.example` to document the flag:

```
NEXT_PUBLIC_PREVIEW_V2_ENABLED=false
```

- [ ] **Step 3: Typecheck + tests**

```bash
npx tsc --noEmit
npm run test
```

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/preview/*.tsx .env.np.local.example
git commit -m "feat(preview): gate v2 variants behind NEXT_PUBLIC_PREVIEW_V2_ENABLED flag"
```

---

## Task 22: Manual smoke + dev env setup

- [ ] **Step 1: Enable flag in dev**

Edit `.env.np.local` (not committed):

```
NEXT_PUBLIC_PREVIEW_V2_ENABLED=true
```

- [ ] **Step 2: Restart dev server**

```bash
pkill -f "next dev" 2>/dev/null
npm run dev
```

- [ ] **Step 3: Smoke checklist (manual browser)**

- [ ] Open `/chat` with flag OFF → v1 render path used (existing behavior).
- [ ] Flag ON → receive an EDIT artifact from BE (or use existing chat session with a past artifact) → v2 frame header shows `EDIT PREVIEW · Workspace` + rev + preview_id.
- [ ] If artifact has `agent_intent` → header compact shows summary, click chevron expands assumptions.
- [ ] CREATE artifact without intent confirmed → gate phase renders Summary + Assumptions + Confirm intent / Rebuild.
- [ ] Click Confirm intent → workspace phase 2 renders.
- [ ] DUPLICATE artifact with editable_fields → tiers render (preserved / adapted / structural).
- [ ] Click Welcome "Create campaign" → composer form appears in preview pane.
- [ ] Fill required fields → Build preview enabled → click → sends chat message placeholder (A2 stub).
- [ ] Field widget edit → dirty dot appears → per-field reset restores value → no BE call (A2 stub state machine immediate-validated).

- [ ] **Step 4: Commit dev env docs if any (optional)**

No commit if `.env.np.local` stays uncommitted (intended).

---

## Task 23: Cypress E2E — variants render v2 shape

**Files:**
- Create: `cypress/e2e/preview_v2_edit.cy.ts`
- Create: `cypress/e2e/preview_v2_create_intent_gate.cy.ts`
- Create: `cypress/e2e/preview_v2_composer.cy.ts`

- [ ] **Step 1: preview_v2_edit.cy.ts**

```ts
// cypress/e2e/preview_v2_edit.cy.ts
describe("Preview v2 — EDIT workspace render", () => {
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";
  const adAccountId = "301031781327416";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`);
  });

  it("renders EDIT preview workspace with intent header + diff", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", (req) => {
      req.reply({
        statusCode: 200,
        headers: { "content-type": "text/event-stream" },
        body: [
          `data: ${JSON.stringify({ type: "preview", preview: { kind: "risk_summary", preview_id: "cmpm_test", totals: { campaigns: 1, adsets: 1, ads: 1 }, blocked_reasons: [], threshold_profile: "conservative", drift_status: "clean", auto_run_eligible: true } })}\n\n`,
          `data: ${JSON.stringify({ type: "preview", preview: { kind: "campaign_diff", preview_id: "cmpm_test", data: { op: "campaign_bundle.edit", source_campaign_id: "fb_1", changed_fields: ["campaigns[0].daily_budget"] } } })}\n\n`,
          `data: ${JSON.stringify({ type: "preview", preview: { kind: "execution_plan", preview_id: "cmpm_test", data: { surface: "fb_campaign_manage", action: "edit", creation_type: "manage-campaign", queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" }, audit: { preview_id: "cmpm_test", contract_version: "campaign_manage_v1", surface: "fb_campaign_manage", action: "edit", revision: 0, dirty: false, source_ref: { workspace_code: "ws", ad_account_id: "act_src", campaign_code: "c", campaign_platform_id: "fb_1" }, source_ad_account_id: "act_src", target_ad_account_id: "act_tgt", changed_fields: ["daily_budget"], changed_entity_ids: [], drift_status: "clean", blocked_reasons: [], threshold_profile: "conservative", payload_fingerprint: "fp", queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" } }, steps: [], blocked_reasons: [] } } })}\n\n`,
          `data: ${JSON.stringify({ type: "result", session_id: "s", cost_usd: 0.01, turns: 1, duration_ms: 100, is_error: false })}\n\n`,
        ].join(""),
      });
    }).as("agentChat");

    cy.get("textarea").type("edit campaign budget{enter}");
    cy.wait("@agentChat");
    // Heuristic smoke: pane should show "EDIT PREVIEW" text (v1 won't)
    cy.contains(/edit preview/i, { timeout: 10000 }).should("be.visible");
  });
});
```

- [ ] **Step 2: preview_v2_create_intent_gate.cy.ts (skeleton)**

```ts
// cypress/e2e/preview_v2_create_intent_gate.cy.ts
describe("Preview v2 — CREATE intent gate", () => {
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}`);
  });

  it("renders agent intent gate when artifact carries source=agent_brief_parse", () => {
    // Skipped until BE emits artifact v2 shape — acts as a pinned ticket.
    // When BE is ready, replace the mock body with a full v2 artifact that
    // sets agent_intent.source="agent_brief_parse" + editable_fields + preview_state="proposed".
    cy.log("Requires BE v2 artifact emission. Manual verification until BE ships.");
  });
});
```

- [ ] **Step 3: preview_v2_composer.cy.ts**

```ts
// cypress/e2e/preview_v2_composer.cy.ts
describe("Preview v2 — composer form", () => {
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}`);
  });

  it("Welcome Create quick action opens composer in preview pane", () => {
    cy.contains("button", /create campaign/i).click();
    cy.contains(/create campaign/i).should("be.visible");
    cy.contains("button", /build preview/i).should("be.visible");
  });

  it("Build preview disabled until required filled", () => {
    cy.contains("button", /create campaign/i).click();
    cy.contains("button", /build preview/i).should("be.disabled");
  });
});
```

- [ ] **Step 4: Run locally (dev server required + env.cypress.local)**

```bash
npx cypress run --spec "cypress/e2e/preview_v2_composer.cy.ts"
```
Expected: composer spec passes; intent-gate spec stays skipped (documentation-only).

- [ ] **Step 5: Commit**

```bash
git add cypress/e2e/preview_v2_edit.cy.ts cypress/e2e/preview_v2_create_intent_gate.cy.ts cypress/e2e/preview_v2_composer.cy.ts
git commit -m "test(cypress): add PRD-03 v2 variant + composer e2e (intent-gate stubbed until BE emits v2)"
```

---

## Task 24: Final verification + A2 ship

- [ ] **Step 1: Full suite**

```bash
npx tsc --noEmit
npm run test
```
Expected: all pass.

- [ ] **Step 2: Push**

```bash
git push origin feature/agent-20260420
```

- [ ] **Step 3: Re-analyze gitnexus**

```bash
gitnexus analyze
```

- [ ] **Step 4: Announce ready for QC**

Note in the PR description: A2 scope complete behind `NEXT_PUBLIC_PREVIEW_V2_ENABLED`. Enable in dev/qc and run the Task 22 smoke checklist. A3 sprint (validate round-trip + structural change + attribution) lands once BE endpoints are live in qc.

---

## Spec coverage self-review

| Spec section | Task covering it |
|---|---|
| §1 Summary — paradigm shift | all tasks |
| §2 Artifact v2 contract | Task 1 |
| §3 Component tree | Tasks 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19 |
| §4 Data flow artifact parse | Task 19 (dispatch) |
| §4 State machine | Tasks 2, 3 |
| §4 User interactions | Tasks 16, 17, 18 (widget onEdit / onReset wired through usePreviewState) |
| §4 Composer submit | Tasks 13, 20 (A2 stub via chat message; A3 swaps to direct POST) |
| §4 Validate round-trip | **A3 — separate plan** |
| §4 Structural change | **A3 — separate plan** |
| §4 Error 3 slots | Task 11 (ArtifactFrame errorSlot) + variant wiring; A3 wires banner for BE validate 422/409 |
| §5 Variants detail | Tasks 16 (CREATE), 17 (EDIT), 18 (DUPLICATE), 13 (composer form) |
| §6 Testing | Tasks 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 (Vitest); Task 23 (Cypress) |
| §7 Rollout / feature flag | Task 21 |
| §8 Out-of-scope | not implemented (intentional defer) |
| §9 BE dependencies | A3 — tracked in separate plan; A2 only needs BE to start emitting v2 shape |

**Gaps flagged:**

- Error banner rendering for 422 / 409 responses is partially deferred to A3 (the widget-inline error path is covered by ArtifactFrame/widget props, but the pane-banner slot is populated only once `use-validate-patch` lands).
- Composer submit in A2 is a stub (sends a chat message). A3 replaces with direct POST.

---

## A3 plan handoff

A3 spins up as a separate implementation plan once BE signals the validate endpoint + structural endpoint + PREVIEW_SUPERSEDED are live in qc. That plan covers:

1. `use-validate-patch` hook + POST `/api/v1/preview/{id}/validate` wiring.
2. Replacing the A2 stub in widgets (immediate-validated) with the real round-trip.
3. `StructuralChangeDialog` + `use-structural-change` + SSE swap + `ParentChainBanner`.
4. `use-attribution-emit` (preview_field_edited + preview_submitted).
5. Publish submit with optimistic `revision` lock, handling 409 PREVIEW_SUPERSEDED error card.
6. Composer direct POST (`/api/v1/preview/composer`) replacing the chat-message stub.

Once A3 ships + QC smoke passes, the feature flag flips on in production.
