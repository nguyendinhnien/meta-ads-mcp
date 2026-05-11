# Sprint 7 — Agent Object Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship M1→M5 từ PRD bundle 2026-05-10: agent chip + scope chips + agent discovery + schedule UI prototype, retiring v1 reasoning toggle.

**Architecture:** Slice-by-slice trong `src/features/global-chat/`. Một hook trung tâm `useAgentScope` (localStorage + custom event) giữ agent + workspace/game/account/campaign/metric_window. Static catalog 4 agent. Schedule modal gated bởi env capability flag.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Vitest, Cypress, Tailwind, shadcn/ui (Drawer, Dialog, Button), `sonner` toasts, `lucide-react` icons.

**Spec reference:** `docs/superpowers/specs/2026-05-10-sprint7-agent-object-chat-design.md`

**LOC budget:** ~870 production / ~210 test. Trigger STOP + 3-option analysis nếu chạm 1500.

---

## Test Setup Notes

Vitest already configured (see `vitest.config.ts`). Test files live next to source (`src/**/*.test.ts(x)`).

```bash
# Single test file
pnpm vitest run src/features/global-chat/lib/use-agent-scope.test.ts

# Watch
pnpm vitest src/features/global-chat/lib/use-agent-scope.test.ts

# Type check
pnpm typecheck
```

Cypress E2E: `pnpm cypress run --spec cypress/e2e/sprint7-agent-objects.cy.ts`.

---

## Task 1: Domain Types + Retire V1 Surfaces

**Files:**
- Create: `src/lib/types/agent-objects.ts`
- Modify: `src/lib/utils.ts:113-115` (drop version arg)
- Modify: `src/lib/api.ts:3763` (drop arg in mcp-tools call)
- Modify: `src/features/global-chat/use-global-chat-messages.ts` (remove `useReasoningMode` hook usage; for now keep URL/body shape — Task 6 will rewrite it)
- Modify: `src/features/global-chat/shell/ChatThread.tsx:10-11,55-56` (remove ReasoningToggle + AgentApiVersionBadge)
- Delete: `src/features/global-chat/lib/use-reasoning-mode.ts`
- Delete: `src/features/global-chat/shell/ReasoningToggle.tsx`
- Delete: `src/features/global-chat/shell/AgentApiVersionBadge.tsx`

- [ ] **Step 1: Create the types file**

Create `src/lib/types/agent-objects.ts`:

```ts
// Sprint 7 PRD bundle 2026-05-10 — central types for agent object chat.
// Lives outside features/global-chat per memory `project_types_convention`.

export type AgentId =
  | "daily_ua_manager"
  | "budget_autopilot"
  | "creative_testing"
  | "generalist";

export type MetricWindowPreset = "yesterday" | "last_7d" | "last_14d" | "last_30d";

export interface MetricWindow {
  preset: MetricWindowPreset;
  /** IANA timezone name. Default 'Asia/Ho_Chi_Minh'. */
  timezone: string;
}

export interface AgentScope {
  activeAgentId: AgentId;
  workspaceCode: string | null;
  gameId: string | null;
  adAccountIds: string[];
  campaignIds: string[];
  metricWindow: MetricWindow;
}

export type AgentNeedField = "workspace" | "game" | "adAccount" | "campaign" | "metricWindow";

export type AgentCategory = "Daily Operations" | "Budget" | "Creative" | "General";

export interface AgentDescriptor {
  id: AgentId;
  displayName: string;
  purpose: string;
  goodFor: string[];
  needs: AgentNeedField[];
  boundary: string;
  primaryCta: string;
  category: AgentCategory;
  schedulable: boolean;
}

export interface ScheduleSpec {
  agentId: AgentId;
  name: string;
  description?: string;
  active: boolean;
  scope: AgentScope;
  frequency: "daily" | "weekly";
  /** HH:mm 24-hour. */
  runTime: string;
  timezone: string;
}

export const DEFAULT_METRIC_WINDOW: MetricWindow = {
  preset: "yesterday",
  timezone: "Asia/Ho_Chi_Minh",
};

export const DEFAULT_AGENT_SCOPE: AgentScope = {
  activeAgentId: "generalist",
  workspaceCode: null,
  gameId: null,
  adAccountIds: [],
  campaignIds: [],
  metricWindow: DEFAULT_METRIC_WINDOW,
};
```

- [ ] **Step 2: Drop version arg from generateBaseAgentApiUrl**

Edit `src/lib/utils.ts:113-115`:

```ts
// BEFORE
export const generateBaseAgentApiUrl = (version: "v1" | "v2") => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/${version}/agent`;
};

// AFTER
export const generateBaseAgentApiUrl = () => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/v2/agent`;
};
```

- [ ] **Step 3: Update mcp-tools call site**

Edit `src/lib/api.ts:3763`:

```ts
// BEFORE
const base = generateBaseAgentApiUrl("v2") + "/mcp-tools";

// AFTER
const base = generateBaseAgentApiUrl() + "/mcp-tools";
```

- [ ] **Step 4: Remove ReasoningToggle + AgentApiVersionBadge from ChatThread**

Edit `src/features/global-chat/shell/ChatThread.tsx`:

- Remove imports at lines 10-11:
  ```ts
  import { AgentApiVersionBadge } from "./AgentApiVersionBadge";
  import { ReasoningToggle } from "./ReasoningToggle";
  ```
- Remove the JSX render at lines 55-56:
  ```tsx
  <ReasoningToggle />
  <AgentApiVersionBadge />
  ```

- [ ] **Step 5: Drop useReasoningMode usage in use-global-chat-messages**

Edit `src/features/global-chat/use-global-chat-messages.ts`:

- Remove the import:
  ```ts
  import { useReasoningMode, type ReasoningMode } from "./lib/use-reasoning-mode";
  ```
- Remove the hook call inside `useGlobalChatMessages`:
  ```ts
  const { mode: reasoningMode } = useReasoningMode();
  ```
- Inside `sendMessage`, replace the V2 branch logic with the v2-only path. Find this block:
  ```ts
  const isV2 = reasoningMode === "v2";
  const contextField = isV2
    ? (recentAssets.length > 0 ? { assets: recentAssets } : {})
    : { workspace_context: workspaceContext };
  ```
  Replace with:
  ```ts
  const contextField = recentAssets.length > 0 ? { assets: recentAssets } : {};
  ```
- Replace the `fetch(...)` URL — find:
  ```ts
  const res = await fetch(`${generateBaseAgentApiUrl(reasoningMode)}/chat`, {
  ```
  Replace with (Task 6 will append `/stream?agent=`; for now leave `/chat` so behaviour is unchanged):
  ```ts
  const res = await fetch(`${generateBaseAgentApiUrl()}/chat`, {
  ```
- Inside `mergeCitations(...)` calls and the function signature, drop the `mode: ReasoningMode` parameter entirely. The function becomes:
  ```ts
  function mergeCitations(
    last: ChatMessage,
    event: { cited_principles?: unknown; cited_cases?: unknown },
  ): Partial<Pick<ChatMessage, "citedPrinciples" | "citedCases">> {
    const patch: Partial<Pick<ChatMessage, "citedPrinciples" | "citedCases">> = {};
    if (Array.isArray(event.cited_principles) && event.cited_principles.length > 0) {
      patch.citedPrinciples = [
        ...(last.citedPrinciples ?? []),
        ...(event.cited_principles as PrincipleCitation[]),
      ];
    }
    if (Array.isArray(event.cited_cases) && event.cited_cases.length > 0) {
      patch.citedCases = [
        ...(last.citedCases ?? []),
        ...(event.cited_cases as MemoryCaseCitation[]),
      ];
    }
    return patch;
  }
  ```
- Update the two call sites (`mergeCitations(last, event, reasoningMode)` → `mergeCitations(last, event)`).
- Drop `reasoningMode` from the `useCallback` deps array.
- Inside `trackMemoryClarification` (defined inside `sendMessage`) and `sendClarificationResponse`, replace the `reasoningMode === "v2"` guards with the V2-only path:
  - In `trackMemoryClarification`: drop the `reasoningMode === "v2"` clause from both the log payload's `willTrack` calculation and the actual `if` guard. Keep the remaining `widget === "memory"` + `default_value` checks.
  - In `sendClarificationResponse`: change `if (value.kind === "memory" && reasoningMode === "v2")` to `if (value.kind === "memory")`. Remove `reasoningMode` from the `useCallback` deps.

- [ ] **Step 6: Delete the retired files**

```bash
rm src/features/global-chat/lib/use-reasoning-mode.ts
rm src/features/global-chat/shell/ReasoningToggle.tsx
rm src/features/global-chat/shell/AgentApiVersionBadge.tsx
```

- [ ] **Step 7: Typecheck**

Run: `pnpm typecheck`
Expected: PASS. If references to deleted modules remain (e.g., from a test file), fix them.

- [ ] **Step 8: Commit**

```bash
git add src/lib/types/agent-objects.ts \
        src/lib/utils.ts \
        src/lib/api.ts \
        src/features/global-chat/use-global-chat-messages.ts \
        src/features/global-chat/shell/ChatThread.tsx \
        src/features/global-chat/lib/use-reasoning-mode.ts \
        src/features/global-chat/shell/ReasoningToggle.tsx \
        src/features/global-chat/shell/AgentApiVersionBadge.tsx
git commit -m "refactor(global-chat): retire v1 reasoning surfaces, add agent-object types

Sprint 7 baseline. generateBaseAgentApiUrl is no-arg (always v2);
ReasoningToggle, AgentApiVersionBadge, useReasoningMode removed.
New domain types in src/lib/types/agent-objects.ts."
```

---

## Task 2: useAgentScope Hook (TDD)

**Files:**
- Test: `src/features/global-chat/lib/use-agent-scope.test.ts`
- Create: `src/features/global-chat/lib/use-agent-scope.ts`

- [ ] **Step 1: Write failing tests**

Create `src/features/global-chat/lib/use-agent-scope.test.ts`:

```ts
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAgentScope, reconcile, STORAGE_KEY } from "./use-agent-scope";
import { DEFAULT_AGENT_SCOPE, type AgentScope } from "@/lib/types/agent-objects";

describe("useAgentScope", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("returns DEFAULT_AGENT_SCOPE when localStorage is empty", () => {
    const { result } = renderHook(() => useAgentScope());
    expect(result.current.scope).toEqual(DEFAULT_AGENT_SCOPE);
  });

  it("setActiveAgent persists to localStorage", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setActiveAgent("daily_ua_manager"));
    expect(result.current.scope.activeAgentId).toBe("daily_ua_manager");
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(stored.activeAgentId).toBe("daily_ua_manager");
  });

  it("clearAgent resets activeAgentId to generalist", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setActiveAgent("budget_autopilot"));
    act(() => result.current.clearAgent());
    expect(result.current.scope.activeAgentId).toBe("generalist");
  });

  it("setScope({workspaceCode}) cascades clear of game/account/campaign", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      workspaceCode: "old_ws",
      gameId: "g1",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ workspaceCode: "new_ws" }));
    expect(result.current.scope).toMatchObject({
      workspaceCode: "new_ws",
      gameId: null,
      adAccountIds: [],
      campaignIds: [],
    });
  });

  it("setScope({workspaceCode: null}) cascades clear of children", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      workspaceCode: "ws",
      gameId: "g1",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ workspaceCode: null }));
    expect(result.current.scope).toMatchObject({
      workspaceCode: null,
      gameId: null,
      adAccountIds: [],
      campaignIds: [],
    });
  });

  it("setScope({adAccountIds: []}) cascades clear of campaignIds", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ adAccountIds: [] }));
    expect(result.current.scope.campaignIds).toEqual([]);
  });

  it("setScope({gameId: null}) does NOT cascade", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      gameId: "g1",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ gameId: null }));
    expect(result.current.scope.adAccountIds).toEqual(["act_1"]);
    expect(result.current.scope.campaignIds).toEqual(["cmp_1"]);
  });

  it("corrupt localStorage payload silently resets to DEFAULT", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    const { result } = renderHook(() => useAgentScope());
    expect(result.current.scope).toEqual(DEFAULT_AGENT_SCOPE);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("agentId not in catalog resets to generalist", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_AGENT_SCOPE, activeAgentId: "made_up_agent" }),
    );
    const { result } = renderHook(() => useAgentScope());
    expect(result.current.scope.activeAgentId).toBe("generalist");
  });
});

describe("reconcile", () => {
  const baseWs = {
    workspaceCode: "ws_a",
    manageGames: ["pusoy", "tongits"],
    manageAdAccounts: [
      { id: "act_1", name: "Meta BRL", type: "facebook" as const },
      { id: "act_2", name: "Google BR", type: "google" as const },
    ],
  };

  it("removes game not in workspace.manageGames", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_a",
      gameId: "removed_game",
      adAccountIds: ["act_1"],
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired.gameId).toBeNull();
    expect(repaired.adAccountIds).toEqual(["act_1"]);
  });

  it("removes adAccountIds not in workspace.manageAdAccounts and clears campaignIds", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_a",
      adAccountIds: ["act_unknown"],
      campaignIds: ["cmp_1"],
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired.adAccountIds).toEqual([]);
    expect(repaired.campaignIds).toEqual([]);
  });

  it("preserves valid fields untouched", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_a",
      gameId: "pusoy",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired).toEqual(scope);
  });

  it("returns scope unchanged when workspaceCode mismatches (different tab)", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_b",
      gameId: "removed_game",
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired).toEqual(scope);
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
pnpm vitest run src/features/global-chat/lib/use-agent-scope.test.ts
```

Expected: ALL FAIL with "Cannot find module './use-agent-scope'".

- [ ] **Step 3: Implement the hook**

Create `src/features/global-chat/lib/use-agent-scope.ts`:

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_AGENT_SCOPE,
  type AgentId,
  type AgentScope,
} from "@/lib/types/agent-objects";

export const STORAGE_KEY = "globalChat.agentScope";
const CHANGE_EVENT = "globalChat.agentScope:change";

const KNOWN_AGENT_IDS: AgentId[] = [
  "daily_ua_manager",
  "budget_autopilot",
  "creative_testing",
  "generalist",
];

function isValidAgentScope(value: unknown): value is AgentScope {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v.activeAgentId !== "string") return false;
  if (!KNOWN_AGENT_IDS.includes(v.activeAgentId as AgentId)) return false;
  if (v.workspaceCode !== null && typeof v.workspaceCode !== "string") return false;
  if (v.gameId !== null && typeof v.gameId !== "string") return false;
  if (!Array.isArray(v.adAccountIds)) return false;
  if (!Array.isArray(v.campaignIds)) return false;
  if (!v.metricWindow || typeof v.metricWindow !== "object") return false;
  return true;
}

function readStored(): AgentScope {
  if (typeof window === "undefined") return DEFAULT_AGENT_SCOPE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AGENT_SCOPE;
    const parsed = JSON.parse(raw);
    if (!isValidAgentScope(parsed)) {
      console.warn("[useAgentScope] invalid stored scope, resetting");
      return DEFAULT_AGENT_SCOPE;
    }
    return parsed;
  } catch (err) {
    console.warn("[useAgentScope] parse failed", err);
    return DEFAULT_AGENT_SCOPE;
  }
}

function writeStored(scope: AgentScope): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scope));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Cascade-clear policy when patching scope (PRD-02 §UX Requirements):
 * - workspaceCode change → clear gameId/adAccountIds/campaignIds.
 * - adAccountIds change → clear campaignIds.
 * - gameId change → no cascade (game is a label filter, not a parent).
 */
function applyCascade(prev: AgentScope, patch: Partial<AgentScope>): AgentScope {
  const next: AgentScope = { ...prev, ...patch };
  if ("workspaceCode" in patch && patch.workspaceCode !== prev.workspaceCode) {
    next.gameId = null;
    next.adAccountIds = [];
    next.campaignIds = [];
  }
  if ("adAccountIds" in patch) {
    const before = prev.adAccountIds.join(",");
    const after = (patch.adAccountIds ?? []).join(",");
    if (before !== after) next.campaignIds = [];
  }
  return next;
}

export interface WorkspacePermissionView {
  workspaceCode: string;
  manageGames: string[];
  manageAdAccounts: Array<{ id: string; name: string; type: "facebook" | "google" }>;
}

/**
 * Repairs an AgentScope against a workspace permission snapshot. Only
 * fires when the saved workspaceCode matches the current workspace —
 * cross-tab/cross-workspace scopes are returned untouched so the user
 * can navigate back without losing state.
 */
export function reconcile(
  scope: AgentScope,
  workspace: WorkspacePermissionView,
): AgentScope {
  if (scope.workspaceCode !== workspace.workspaceCode) return scope;
  const validGame = scope.gameId == null || workspace.manageGames.includes(scope.gameId);
  const validAccounts = scope.adAccountIds.every((id) =>
    workspace.manageAdAccounts.some((a) => a.id === id),
  );
  if (validGame && validAccounts) return scope;
  return {
    ...scope,
    gameId: validGame ? scope.gameId : null,
    adAccountIds: validAccounts ? scope.adAccountIds : [],
    campaignIds: validAccounts ? scope.campaignIds : [],
  };
}

export function useAgentScope() {
  const [scope, setScopeState] = useState<AgentScope>(DEFAULT_AGENT_SCOPE);

  useEffect(() => {
    setScopeState(readStored());
    const sync = () => setScopeState(readStored());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setActiveAgent = useCallback((id: AgentId) => {
    setScopeState((prev) => {
      const next = { ...prev, activeAgentId: id };
      writeStored(next);
      return next;
    });
  }, []);

  const setScope = useCallback((patch: Partial<AgentScope>) => {
    setScopeState((prev) => {
      const next = applyCascade(prev, patch);
      writeStored(next);
      return next;
    });
  }, []);

  const clearAgent = useCallback(() => {
    setActiveAgent("generalist");
  }, [setActiveAgent]);

  return { scope, setActiveAgent, setScope, clearAgent };
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
pnpm vitest run src/features/global-chat/lib/use-agent-scope.test.ts
```

Expected: 13 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/use-agent-scope.ts \
        src/features/global-chat/lib/use-agent-scope.test.ts
git commit -m "feat(global-chat): add useAgentScope hook with cascade + reconcile"
```

---

## Task 3: Static Agent Catalog (TDD)

**Files:**
- Test: `src/features/global-chat/lib/agent-catalog.test.ts`
- Create: `src/features/global-chat/lib/agent-catalog.ts`

- [ ] **Step 1: Write failing tests**

Create `src/features/global-chat/lib/agent-catalog.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { AGENT_CATALOG, getAgentById, getSchedulableAgents } from "./agent-catalog";

describe("AGENT_CATALOG", () => {
  it("contains exactly 4 agents", () => {
    expect(AGENT_CATALOG).toHaveLength(4);
  });

  it("each agent has all required fields", () => {
    for (const a of AGENT_CATALOG) {
      expect(a.id).toBeTruthy();
      expect(a.displayName).toBeTruthy();
      expect(a.purpose).toBeTruthy();
      expect(a.boundary).toBeTruthy();
      expect(a.primaryCta).toBeTruthy();
      expect(a.category).toBeTruthy();
      expect(typeof a.schedulable).toBe("boolean");
      expect(Array.isArray(a.goodFor)).toBe(true);
      expect(Array.isArray(a.needs)).toBe(true);
    }
  });

  it("agent ids match the AgentId union", () => {
    const expected = ["daily_ua_manager", "budget_autopilot", "creative_testing", "generalist"];
    expect(AGENT_CATALOG.map((a) => a.id).sort()).toEqual(expected.sort());
  });
});

describe("getAgentById", () => {
  it("returns the descriptor for a known id", () => {
    expect(getAgentById("daily_ua_manager")?.displayName).toBe("Daily UA Manager");
  });

  it("returns undefined for an unknown id", () => {
    expect(getAgentById("not_an_agent")).toBeUndefined();
  });
});

describe("getSchedulableAgents", () => {
  it("returns daily_ua_manager and budget_autopilot only (PRD-04 V1)", () => {
    const ids = getSchedulableAgents().map((a) => a.id).sort();
    expect(ids).toEqual(["budget_autopilot", "daily_ua_manager"]);
  });
});
```

- [ ] **Step 2: Verify failure**

```bash
pnpm vitest run src/features/global-chat/lib/agent-catalog.test.ts
```

Expected: FAIL "Cannot find module './agent-catalog'".

- [ ] **Step 3: Implement the catalog**

Create `src/features/global-chat/lib/agent-catalog.ts`:

```ts
import type { AgentDescriptor, AgentId } from "@/lib/types/agent-objects";

export const AGENT_CATALOG: readonly AgentDescriptor[] = [
  {
    id: "daily_ua_manager",
    displayName: "Daily UA Manager",
    purpose: "Tạo daily UA brief đã verify data, watchlist và recommendation an toàn.",
    goodFor: ["Daily morning brief", "Multi-account snapshot", "Watchlist và blockers"],
    needs: ["workspace", "game", "adAccount"],
    boundary: "Analysis và preview only. Execute requires explicit confirmation.",
    primaryCta: "Tạo brief UA hôm nay",
    category: "Daily Operations",
    schedulable: true,
  },
  {
    id: "budget_autopilot",
    displayName: "Budget Autopilot",
    purpose: "Khuyến nghị scale/hold/reduce/pause cho budget an toàn.",
    goodFor: ["Daily budget review", "Account hit/miss target"],
    needs: ["workspace", "adAccount"],
    boundary: "Preview-only; execute chỉ sau khi anh xác nhận rõ.",
    primaryCta: "Kiểm tra scale/hold/reduce",
    category: "Budget",
    schedulable: true,
  },
  {
    id: "creative_testing",
    displayName: "Creative Testing",
    purpose: "Phân loại creative: winner/loser/fatigue, đề xuất safe test.",
    goodFor: ["Tuần phân tích creative", "Đề xuất safe test plan"],
    needs: ["workspace", "adAccount", "campaign", "metricWindow"],
    boundary: "Preview-only; internal execute chỉ sau xác nhận.",
    primaryCta: "Phân loại creative",
    category: "Creative",
    schedulable: false,
  },
  {
    id: "generalist",
    displayName: "Generalist",
    purpose: "Hỏi đáp tự do, không inject specialist skill.",
    goodFor: ["Khám phá tự do", "Câu hỏi không thuộc 3 domain trên"],
    needs: [],
    boundary: "Legacy chat path.",
    primaryCta: "Hỏi bất kỳ",
    category: "General",
    schedulable: false,
  },
] as const;

export function getAgentById(id: string): AgentDescriptor | undefined {
  return AGENT_CATALOG.find((a) => a.id === (id as AgentId));
}

export function getSchedulableAgents(): AgentDescriptor[] {
  return AGENT_CATALOG.filter((a) => a.schedulable);
}
```

- [ ] **Step 4: Verify pass**

```bash
pnpm vitest run src/features/global-chat/lib/agent-catalog.test.ts
```

Expected: 5 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/agent-catalog.ts \
        src/features/global-chat/lib/agent-catalog.test.ts
git commit -m "feat(global-chat): add static agent catalog for Sprint 7"
```

---

## Task 4: AgentChip Component

**Files:**
- Create: `src/features/global-chat/shell/AgentChip.tsx`

- [ ] **Step 1: Implement the component**

Create `src/features/global-chat/shell/AgentChip.tsx`:

```tsx
"use client";

import { XIcon, BotIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAgentById } from "../lib/agent-catalog";
import type { AgentId } from "@/lib/types/agent-objects";

interface Props {
  agentId: AgentId;
  onClick: () => void;
  onRemove: () => void;
}

export function AgentChip({ agentId, onClick, onRemove }: Props) {
  if (agentId === "generalist") return null;
  const descriptor = getAgentById(agentId);
  if (!descriptor) return null;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
        "border border-primary/30 bg-primary/10 text-primary",
      )}
      title={descriptor.boundary}
    >
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1.5"
        aria-label={`Agent ${descriptor.displayName} - mở info`}
      >
        <BotIcon className="size-3.5" />
        <span className="font-medium">{descriptor.displayName}</span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 hover:bg-primary/20"
        aria-label={`Bỏ agent ${descriptor.displayName}`}
      >
        <XIcon className="size-3" />
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/AgentChip.tsx
git commit -m "feat(global-chat): AgentChip component"
```

---

## Task 5: Wire Agent Routing in sendMessage + respondedByAgentId Tag

**Files:**
- Modify: `src/features/global-chat/chat-types.ts` (add `respondedByAgentId` field)
- Modify: `src/features/global-chat/use-global-chat-messages.ts` (URL `/chat/stream?agent=` + body fields + tag)
- Modify: `src/lib/agent/error-messages.ts` (add UNKNOWN_AGENT entry)

- [ ] **Step 1: Add respondedByAgentId field to ChatMessage**

Edit `src/features/global-chat/chat-types.ts`. Find the `ChatMessage` interface and add:

```ts
import type { AgentId } from "@/lib/types/agent-objects";

// inside ChatMessage interface:
respondedByAgentId?: AgentId;
```

(Place the field next to other optional metadata fields like `errorMeta` or `resultMeta`.)

- [ ] **Step 2: Add UNKNOWN_AGENT error entry**

Edit `src/lib/agent/error-messages.ts`. Inside the `V2_ERROR_MESSAGES` object add:

```ts
UNKNOWN_AGENT: {
  message: "Agent này không khả dụng. Anh có thể chuyển sang Generalist hoặc chọn agent khác.",
  hint: "Specialist agent BE chưa nhận diện — fallback Generalist là an toàn.",
  retryable: false,
},
```

- [ ] **Step 3: Wire useAgentScope into sendMessage and rewrite URL + body**

Edit `src/features/global-chat/use-global-chat-messages.ts`:

- Import the hook at the top of the file:
  ```ts
  import { useAgentScope } from "./lib/use-agent-scope";
  ```
- Inside `useGlobalChatMessages`, add the hook call near the existing `useGlobalChat()` hook:
  ```ts
  const { scope: agentScope } = useAgentScope();
  ```
- Inside `sendMessage`, after `setIsStreaming(true);` and before `abortRef.current = new AbortController();`, take a snapshot:
  ```ts
  const snapshot = agentScope;  // freeze for race protection
  ```
- Tag the streaming assistant message right where it's created (the `setMessages([...history, { role: "assistant", ... isStreaming: true }])` block):
  ```ts
  setMessages([...history, {
    role: "assistant", content: "", toolCalls: [], thinkingBlocks: [], subAgents: [],
    isStreaming: true,
    respondedByAgentId: snapshot.activeAgentId,
  }]);
  ```
- Replace the `fetch(...)` URL line:
  ```ts
  // BEFORE
  const res = await fetch(`${generateBaseAgentApiUrl()}/chat`, {
  // AFTER
  const res = await fetch(
    `${generateBaseAgentApiUrl()}/chat/stream?agent=${snapshot.activeAgentId}`,
    {
  ```
- Inside the `body: JSON.stringify({ ... })`, replace the existing body with the snapshot-driven shape:
  ```ts
  body: JSON.stringify({
    message: text,
    messages: outgoing,
    game: null,
    workspace_code: snapshot.workspaceCode,
    ad_account_id: snapshot.adAccountIds[0] ?? null,
    game_id: snapshot.gameId,
    campaign_ids: snapshot.campaignIds,
    metric_window: snapshot.metricWindow,
    ...contextField,
    ...(lastPreviewId ? { last_preview_id: lastPreviewId } : {}),
    ...(clarificationResponse ? { clarification_response: clarificationResponse } : {}),
    ...(agentSessionRef.current ? { session_id: agentSessionRef.current } : {}),
  }),
  ```
- Also update the existing `adAccountId` derivation block to use the snapshot. The existing line:
  ```ts
  const adAccountId = firstNonBlank(searchParams.get("adAccountId"), keys.workspace?.manageAdAccounts?.[0]?.id);
  ```
  Stays — `recentAssets` fetch still uses it. Do not remove.

- [ ] **Step 4: Run typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/chat-types.ts \
        src/features/global-chat/use-global-chat-messages.ts \
        src/lib/agent/error-messages.ts
git commit -m "feat(global-chat): route chat send via /chat/stream?agent=<id>

Reads activeAgentId + workspace/game/account/campaign/metric_window
from useAgentScope at fetch start (race-protected snapshot). Tags
the in-flight assistant message with respondedByAgentId so the
chat thread can flag mid-stream agent switches. Adds UNKNOWN_AGENT
error code copy."
```

---

## Task 6: Render respondedByAgentId Mismatch Badge + UNKNOWN_AGENT Action

**Files:**
- Modify: `src/features/global-chat/ChatMessages.tsx`

- [ ] **Step 1: Add mismatch badge + fallback action button**

Edit `src/features/global-chat/ChatMessages.tsx`. Near the assistant message rendering branch:

```tsx
import { useAgentScope } from "./lib/use-agent-scope";
import { getAgentById } from "./lib/agent-catalog";

// inside the component:
const { scope, clearAgent } = useAgentScope();

// inside the assistant message render (where errorMeta and content render):
{msg.role === "assistant" && msg.respondedByAgentId
  && msg.respondedByAgentId !== scope.activeAgentId && (
    <span className="text-xs text-muted-foreground italic">
      Trả lời bởi {getAgentById(msg.respondedByAgentId)?.displayName ?? msg.respondedByAgentId}
    </span>
)}

{msg.role === "assistant" && msg.errorMeta?.code === "UNKNOWN_AGENT" && (
  <div className="mt-2 flex gap-2">
    <button
      type="button"
      className="text-xs underline"
      onClick={() => {
        clearAgent();
        // Note: re-send is the user's responsibility — Generalist takes
        // over on the next typed message. We intentionally do not auto-resend.
      }}
    >
      Chuyển sang Generalist
    </button>
  </div>
)}
```

If the file already has nuanced rendering for `errorMeta` and assistant content, integrate the two blocks alongside existing branches without duplicating wrappers. Place both near the message content but below it.

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/ChatMessages.tsx
git commit -m "feat(global-chat): show 'replied by <agent>' on mismatch + UNKNOWN_AGENT fallback button"
```

---

## Task 7: ScopeChips Component

**Files:**
- Create: `src/features/global-chat/shell/ScopeChips.tsx`

- [ ] **Step 1: Implement**

Create `src/features/global-chat/shell/ScopeChips.tsx`:

```tsx
"use client";

import { XIcon, FolderIcon, GamepadIcon, WalletIcon, MegaphoneIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useAgentScope } from "../lib/use-agent-scope";

interface Props {
  onEdit: () => void;
}

export function ScopeChips({ onEdit }: Props) {
  const { scope, setScope } = useAgentScope();
  const { keys } = useKeys();

  const workspace = keys.workspace?.workspaceCode === scope.workspaceCode ? keys.workspace : null;
  const adAccountLabel = workspace?.manageAdAccounts.find((a) => a.id === scope.adAccountIds[0])?.name ?? null;

  if (!scope.workspaceCode) {
    return (
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-muted-foreground/40 px-2.5 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary"
      >
        <FolderIcon className="size-3.5" />
        Chọn workspace để bắt đầu
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Chip
        icon={<FolderIcon className="size-3.5" />}
        label={`Workspace: ${workspace?.name ?? scope.workspaceCode}`}
        onClick={onEdit}
        onRemove={() => setScope({ workspaceCode: null })}
      />
      {scope.gameId && (
        <Chip
          icon={<GamepadIcon className="size-3.5" />}
          label={`Game: ${scope.gameId}`}
          onClick={onEdit}
          onRemove={() => setScope({ gameId: null })}
        />
      )}
      {adAccountLabel && (
        <Chip
          icon={<WalletIcon className="size-3.5" />}
          label={`Ad Account: ${adAccountLabel}`}
          onClick={onEdit}
          onRemove={() => setScope({ adAccountIds: [] })}
        />
      )}
      {scope.campaignIds.length > 0 && (
        <Chip
          icon={<MegaphoneIcon className="size-3.5" />}
          label={`Campaign: ${scope.campaignIds.length} đã chọn`}
          onClick={onEdit}
          onRemove={() => setScope({ campaignIds: [] })}
        />
      )}
    </div>
  );
}

function Chip(props: { icon: React.ReactNode; label: string; onClick: () => void; onRemove: () => void }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
        "border border-border bg-muted text-foreground",
      )}
    >
      <button type="button" onClick={props.onClick} className="inline-flex items-center gap-1.5">
        {props.icon}
        <span>{props.label}</span>
      </button>
      <button
        type="button"
        onClick={props.onRemove}
        className="rounded-full p-0.5 hover:bg-foreground/10"
        aria-label={`Bỏ ${props.label}`}
      >
        <XIcon className="size-3" />
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ScopeChips.tsx
git commit -m "feat(global-chat): ScopeChips strip with cascade clear actions"
```

---

## Task 8: ScopePickerDrawer Component

**Files:**
- Create: `src/features/global-chat/shell/ScopePickerDrawer.tsx`

- [ ] **Step 1: Implement**

Create `src/features/global-chat/shell/ScopePickerDrawer.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useKeys } from "@/providers/keys-provider";
import { useAgentScope } from "../lib/use-agent-scope";

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * 4-step picker: workspace → game → ad account → campaign.
 * Game/ad-account list is filtered against the current workspace's
 * manageGames/manageAdAccounts (workspace ↔ game is M:N, see
 * src/lib/types.ts:381 WorkspaceConfig).
 *
 * Campaign endpoint is not wired in Sprint 7 — BE-03 follow-up
 * (Linear UA-platforms ticket). Renders a placeholder explaining
 * the deferred state instead of guessing.
 */
export function ScopePickerDrawer({ open, onClose }: Props) {
  const { keys } = useKeys();
  const { scope, setScope } = useAgentScope();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const workspace = keys.workspace;
  const games = workspace?.manageGames ?? [];
  const adAccounts = workspace?.manageAdAccounts ?? [];

  return (
    <Drawer open={open} onClose={onClose}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Chọn scope cho agent</DrawerTitle>
        </DrawerHeader>
        <div className="space-y-4 px-4 pb-4">
          <Stepper step={step} />

          {step === 1 && (
            <Section title="1. Workspace">
              {workspace ? (
                <Button
                  variant={scope.workspaceCode === workspace.workspaceCode ? "default" : "outline"}
                  onClick={() => {
                    setScope({ workspaceCode: workspace.workspaceCode });
                    setStep(2);
                  }}
                >
                  {workspace.name}
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Chưa load được workspace từ keys-provider. Vui lòng reload.
                </p>
              )}
            </Section>
          )}

          {step === 2 && (
            <Section title="2. Game (optional)">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={scope.gameId == null ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setScope({ gameId: null });
                    setStep(3);
                  }}
                >
                  Bỏ qua
                </Button>
                {games.map((g) => (
                  <Button
                    key={g}
                    variant={scope.gameId === g ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setScope({ gameId: g });
                      setStep(3);
                    }}
                  >
                    {g}
                  </Button>
                ))}
              </div>
            </Section>
          )}

          {step === 3 && (
            <Section title="3. Ad account">
              <div className="flex flex-col gap-2">
                {adAccounts.map((a) => (
                  <Button
                    key={a.id}
                    variant={scope.adAccountIds.includes(a.id) ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setScope({ adAccountIds: [a.id] });
                      setStep(4);
                    }}
                  >
                    {a.name} ({a.type})
                  </Button>
                ))}
              </div>
            </Section>
          )}

          {step === 4 && (
            <Section title="4. Campaign (optional)">
              <p className="text-sm text-muted-foreground">
                Chọn campaign chưa khả dụng — BE endpoint pending (BE-03). Tạm thời gửi
                request không lọc theo campaign.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setScope({ campaignIds: [] })}>
                  Bỏ qua
                </Button>
                <Button onClick={onClose}>Hoàn tất</Button>
              </div>
            </Section>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="ghost" size="sm" disabled={step === 1} onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}>
              Quay lại
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <div className="flex gap-1 text-xs">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={n <= step ? "h-1 flex-1 bg-primary" : "h-1 flex-1 bg-muted"}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Verify Drawer component is available**

Run: `ls src/components/ui/drawer.tsx`
Expected: file exists. If not, install via `pnpm dlx shadcn@latest add drawer` then commit the component file separately before continuing.

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/shell/ScopePickerDrawer.tsx
git commit -m "feat(global-chat): ScopePickerDrawer 4-step picker"
```

---

## Task 9: AgentDiscoveryDrawer Component

**Files:**
- Create: `src/features/global-chat/shell/AgentDiscoveryDrawer.tsx`

- [ ] **Step 1: Implement**

Create `src/features/global-chat/shell/AgentDiscoveryDrawer.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AGENT_CATALOG } from "../lib/agent-catalog";
import { useAgentScope } from "../lib/use-agent-scope";
import type { AgentDescriptor, AgentId } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  onSchedule?: (agentId: AgentId) => void;
}

export function AgentDiscoveryDrawer({ open, onClose, onSchedule }: Props) {
  const { setActiveAgent } = useAgentScope();
  const [query, setQuery] = useState("");
  const isDevMode = process.env.NEXT_PUBLIC_DEV_MODE === "true";

  const filtered = AGENT_CATALOG.filter((a) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      a.displayName.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q)
    );
  });

  return (
    <Drawer open={open} onClose={onClose}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Chọn agent</DrawerTitle>
        </DrawerHeader>
        <div className="space-y-3 px-4 pb-4">
          <Input placeholder="Tìm agent theo tên / category" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="grid gap-3">
            {filtered.map((a) => (
              <AgentCard
                key={a.id}
                descriptor={a}
                onUseInChat={() => {
                  setActiveAgent(a.id);
                  onClose();
                }}
                onSchedule={a.schedulable && onSchedule ? () => onSchedule(a.id) : undefined}
                isDevMode={isDevMode}
              />
            ))}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function AgentCard({
  descriptor,
  onUseInChat,
  onSchedule,
  isDevMode,
}: {
  descriptor: AgentDescriptor;
  onUseInChat: () => void;
  onSchedule?: () => void;
  isDevMode: boolean;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="flex items-baseline justify-between">
        <h4 className="font-semibold">{descriptor.displayName}</h4>
        <span className="text-xs text-muted-foreground">{descriptor.category}</span>
      </div>
      <p className="text-sm">{descriptor.purpose}</p>
      {descriptor.goodFor.length > 0 && (
        <ul className="list-inside list-disc text-xs text-muted-foreground">
          {descriptor.goodFor.map((g) => <li key={g}>{g}</li>)}
        </ul>
      )}
      {descriptor.needs.length > 0 && (
        <p className="text-xs">
          <span className="font-medium">Cần: </span>
          {descriptor.needs.join(", ")}
        </p>
      )}
      <p className="text-xs italic text-amber-700 dark:text-amber-400">
        {descriptor.boundary}
      </p>
      {isDevMode && (
        <p className="text-[11px] text-muted-foreground">
          id: <code>{descriptor.id}</code>
        </p>
      )}
      <div className="flex gap-2 pt-1">
        <Button size="sm" onClick={onUseInChat}>Use in chat</Button>
        {onSchedule && <Button size="sm" variant="outline" onClick={onSchedule}>Schedule</Button>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/AgentDiscoveryDrawer.tsx
git commit -m "feat(global-chat): AgentDiscoveryDrawer with search + dev-mode id"
```

---

## Task 10: useScheduleCapability Hook (TDD)

**Files:**
- Test: `src/features/global-chat/lib/use-schedule-capability.test.ts`
- Create: `src/features/global-chat/lib/use-schedule-capability.ts`

- [ ] **Step 1: Write failing tests**

Create `src/features/global-chat/lib/use-schedule-capability.test.ts`:

```ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleCapability } from "./use-schedule-capability";

const ENV_KEY = "NEXT_PUBLIC_SCHEDULE_ENABLED";

describe("useScheduleCapability", () => {
  let original: string | undefined;

  beforeEach(() => {
    original = process.env[ENV_KEY];
  });

  afterEach(() => {
    if (original === undefined) delete process.env[ENV_KEY];
    else process.env[ENV_KEY] = original;
  });

  it("returns enabled=false when env var unset", () => {
    delete process.env[ENV_KEY];
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });

  it("returns enabled=true when env var = 'true'", () => {
    process.env[ENV_KEY] = "true";
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(true);
  });

  it("returns enabled=false when env var = 'false'", () => {
    process.env[ENV_KEY] = "false";
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });

  it("returns enabled=false when env var = '1'", () => {
    process.env[ENV_KEY] = "1";
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(false);
  });
});
```

- [ ] **Step 2: Verify failure**

```bash
pnpm vitest run src/features/global-chat/lib/use-schedule-capability.test.ts
```

Expected: FAIL with "Cannot find module".

- [ ] **Step 3: Implement**

Create `src/features/global-chat/lib/use-schedule-capability.ts`:

```ts
"use client";

/**
 * M4 capability flag — Schedule UI submit is disabled at compile time
 * unless NEXT_PUBLIC_SCHEDULE_ENABLED='true'. BE Schedule CRUD (BE-04)
 * is pending; flipping the env var alone is not enough to ship the
 * happy path — Sprint 8 will wire fetch().
 */
export function useScheduleCapability() {
  const enabled = process.env.NEXT_PUBLIC_SCHEDULE_ENABLED === "true";
  return { enabled };
}
```

- [ ] **Step 4: Verify pass**

```bash
pnpm vitest run src/features/global-chat/lib/use-schedule-capability.test.ts
```

Expected: 4 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/use-schedule-capability.ts \
        src/features/global-chat/lib/use-schedule-capability.test.ts
git commit -m "feat(global-chat): useScheduleCapability env-driven flag"
```

---

## Task 11: ScheduleModal Component

**Files:**
- Create: `src/features/global-chat/shell/ScheduleModal.tsx`

- [ ] **Step 1: Implement**

Create `src/features/global-chat/shell/ScheduleModal.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAgentScope } from "../lib/use-agent-scope";
import { useScheduleCapability } from "../lib/use-schedule-capability";
import { getAgentById } from "../lib/agent-catalog";
import type { AgentId } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  initialAgentId?: AgentId;
}

export function ScheduleModal({ open, onClose, initialAgentId }: Props) {
  const { scope } = useAgentScope();
  const { enabled } = useScheduleCapability();
  const agentId = initialAgentId ?? scope.activeAgentId;
  const agent = getAgentById(agentId);

  const [name, setName] = useState(`${agent?.displayName ?? "Agent"} run`);
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [runTime, setRunTime] = useState("09:00");
  const [timezone, setTimezone] = useState(scope.metricWindow.timezone);

  const handleSubmit = () => {
    // Sprint 7 stub — BE Schedule CRUD pending (BE-04).
    // Sprint 8 will wire `POST /v1/schedules`.
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Lập lịch agent</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>Tên lịch</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <Label>Ghi chú (optional)</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>

          <div className="flex items-center gap-2">
            <Switch checked={active} onCheckedChange={setActive} />
            <Label>Active</Label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tần suất</Label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as "daily" | "weekly")}
                className="w-full rounded border border-input bg-background px-2 py-1 text-sm"
              >
                <option value="daily">Hàng ngày</option>
                <option value="weekly">Hàng tuần</option>
              </select>
            </div>
            <div>
              <Label>Giờ chạy</Label>
              <Input type="time" value={runTime} onChange={(e) => setRunTime(e.target.value)} />
            </div>
          </div>

          <div>
            <Label>Timezone</Label>
            <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
          </div>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <p className="font-medium">{agent?.displayName ?? agentId}</p>
            <p className="text-xs text-muted-foreground">
              Scope: {scope.workspaceCode ?? "Chưa chọn workspace"}
              {scope.gameId ? ` / ${scope.gameId}` : ""}
              {scope.adAccountIds[0] ? ` / ${scope.adAccountIds[0]}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              When: {frequency === "daily" ? "Mỗi ngày" : "Mỗi tuần"} lúc {runTime} {timezone}
            </p>
            <p className="text-xs text-muted-foreground">Mode: Brief + preview only</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Huỷ</Button>
          <Button
            onClick={handleSubmit}
            disabled={!enabled}
            title={!enabled ? "Đang chờ BE schedule API (BE-04). Sẽ bật trong Sprint 8." : undefined}
          >
            Tạo lịch
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Verify Dialog/Switch components are available**

Run: `ls src/components/ui/dialog.tsx src/components/ui/switch.tsx src/components/ui/label.tsx`
Expected: all three exist. If any are missing install via `pnpm dlx shadcn@latest add <name>` and commit separately.

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/shell/ScheduleModal.tsx
git commit -m "feat(global-chat): ScheduleModal capability-flag-gated form"
```

---

## Task 12: Wire Toolbar Buttons in ChatInput

**Files:**
- Modify: `src/features/global-chat/shell/ChatInput.tsx`
- Modify: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 1: Add scope-based send guard + toolbar buttons in ChatInput**

Edit `src/features/global-chat/shell/ChatInput.tsx`:

- Add the new imports at top:
  ```ts
  import { BotIcon, FolderIcon, CalendarIcon } from "lucide-react";
  import { useAgentScope } from "../lib/use-agent-scope";
  ```
- Extend the `Props` interface:
  ```ts
  interface Props {
    isStreaming: boolean;
    onSend: (text: string) => void;
    onStop: () => void;
    onNewChat: () => void;
    onClearSession: () => void;
    onOpenHelp: () => void;
    onOpenAgents: () => void;       // NEW
    onOpenContext: () => void;      // NEW
    onOpenSchedule: () => void;     // NEW
    lastUserMessage: string;
  }
  ```
- Read scope inside the component:
  ```ts
  const { scope } = useAgentScope();
  const requiresWorkspace = scope.activeAgentId !== "generalist";
  const blockedByEmptyScope = requiresWorkspace && scope.workspaceCode == null;
  ```
- Modify the `handleSend` early-return guard:
  ```ts
  const handleSend = () => {
    const text = input.trim();
    if (!text || blockedByEmptyScope) return;
    // ... existing logic
  };
  ```
- Add a toolbar row (above or beside the existing send button area, depending on the current JSX). Include three new buttons:
  ```tsx
  <div className="flex items-center gap-2 px-2 py-1">
    <Button type="button" size="sm" variant="ghost" onClick={onOpenAgents}>
      <BotIcon className="size-3.5 mr-1" /> Agents
    </Button>
    <Button type="button" size="sm" variant="ghost" onClick={onOpenContext}>
      <FolderIcon className="size-3.5 mr-1" /> Context
    </Button>
    <Button type="button" size="sm" variant="ghost" onClick={onOpenSchedule}>
      <CalendarIcon className="size-3.5 mr-1" /> Schedule
    </Button>
    {blockedByEmptyScope && (
      <span className="ml-2 text-xs text-muted-foreground">
        Chọn workspace để gửi tin
      </span>
    )}
  </div>
  ```
- Disable the existing Send button when `blockedByEmptyScope`:
  ```tsx
  <Button onClick={handleSend} disabled={isStreaming || !input.trim() || blockedByEmptyScope}>
  ```

- [ ] **Step 2: Wire chips + drawers + modal in ChatShell**

Edit `src/features/global-chat/shell/ChatShell.tsx`:

- Add imports:
  ```ts
  import { useState } from "react";
  import { AgentChip } from "./AgentChip";
  import { ScopeChips } from "./ScopeChips";
  import { AgentDiscoveryDrawer } from "./AgentDiscoveryDrawer";
  import { ScopePickerDrawer } from "./ScopePickerDrawer";
  import { ScheduleModal } from "./ScheduleModal";
  import { useAgentScope } from "../lib/use-agent-scope";
  import type { AgentId } from "@/lib/types/agent-objects";
  ```
- Inside the component add state + handlers near the top:
  ```ts
  const { scope, clearAgent } = useAgentScope();
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const [scopeDrawerOpen, setScopeDrawerOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAgentId, setScheduleAgentId] = useState<AgentId | undefined>(undefined);

  const openSchedule = (agentId?: AgentId) => {
    setScheduleAgentId(agentId);
    setScheduleOpen(true);
  };
  ```
- Render the chips area near the composer (above ChatInput in the JSX tree):
  ```tsx
  <div className="flex flex-wrap items-center gap-2 px-3 py-2">
    <AgentChip
      agentId={scope.activeAgentId}
      onClick={() => setAgentDrawerOpen(true)}
      onRemove={clearAgent}
    />
    <ScopeChips onEdit={() => setScopeDrawerOpen(true)} />
  </div>
  ```
- Pass the new props down to ChatInput:
  ```tsx
  <ChatInput
    /* existing props */
    onOpenAgents={() => setAgentDrawerOpen(true)}
    onOpenContext={() => setScopeDrawerOpen(true)}
    onOpenSchedule={() => openSchedule()}
  />
  ```
- Render the drawers + modal once at the end of the component tree:
  ```tsx
  <AgentDiscoveryDrawer
    open={agentDrawerOpen}
    onClose={() => setAgentDrawerOpen(false)}
    onSchedule={(agentId) => {
      setAgentDrawerOpen(false);
      openSchedule(agentId);
    }}
  />
  <ScopePickerDrawer open={scopeDrawerOpen} onClose={() => setScopeDrawerOpen(false)} />
  <ScheduleModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} initialAgentId={scheduleAgentId} />
  ```

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 4: Smoke test the build**

Run: `pnpm dev`
Manually verify: `/chat` loads, [Agents] / [Context] / [Schedule] buttons render in composer toolbar, drawers open and close.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/ChatInput.tsx \
        src/features/global-chat/shell/ChatShell.tsx
git commit -m "feat(global-chat): wire AgentChip/ScopeChips + 3 drawer entry points"
```

---

## Task 13: Post-load Reconciliation in ChatShell

**Files:**
- Modify: `src/features/global-chat/shell/ChatShell.tsx` (add useEffect)

- [ ] **Step 1: Add reconciliation effect**

Edit `src/features/global-chat/shell/ChatShell.tsx`.

Add the imports at the top:

```ts
import { useEffect } from "react";
import { toast } from "sonner";
import { useKeys } from "@/providers/keys-provider";
import { reconcile } from "../lib/use-agent-scope";
```

In Task 12 you already destructured `{ scope, setActiveAgent, setScope, clearAgent }` from `useAgentScope()` and rendered the chips. Add `keys` from `useKeys()` and the reconciliation effect right after that hook call:

```ts
const { keys } = useKeys();

useEffect(() => {
  const ws = keys.workspace;
  if (!ws) return;
  if (scope.workspaceCode !== ws.workspaceCode) return;
  const repaired = reconcile(scope, {
    workspaceCode: ws.workspaceCode,
    manageGames: ws.manageGames,
    manageAdAccounts: ws.manageAdAccounts,
  });
  const drifted =
    repaired.gameId !== scope.gameId ||
    repaired.adAccountIds.join(",") !== scope.adAccountIds.join(",") ||
    repaired.campaignIds.join(",") !== scope.campaignIds.join(",");
  if (drifted) {
    setScope({
      gameId: repaired.gameId,
      adAccountIds: repaired.adAccountIds,
      campaignIds: repaired.campaignIds,
    });
    toast("Một phần scope đã được reset do quyền workspace thay đổi.");
  }
}, [keys.workspace, scope, setScope]);
```

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ChatShell.tsx
git commit -m "feat(global-chat): reconcile agent scope against workspace permissions on load"
```

---

## Task 14: Cypress Smoke Tests

**Files:**
- Create: `cypress/e2e/sprint7-agent-objects.cy.ts`

- [ ] **Step 1: Inspect existing fixtures**

Run: `ls cypress/fixtures cypress/support`
Expected: existing setup with login + workspace fixtures. Reuse them.

- [ ] **Step 2: Write the smoke spec**

Create `cypress/e2e/sprint7-agent-objects.cy.ts`:

```ts
/// <reference types="cypress" />

describe("Sprint 7 — Agent objects in chat", () => {
  beforeEach(() => {
    cy.session("ws-pusoy-dn", () => {
      cy.visit("/login");
      // Reuse project login helper if present; otherwise manual login here.
    });
    cy.visit("/chat");
    cy.window().then((win) => {
      win.localStorage.setItem(
        "globalChat.agentScope",
        JSON.stringify({
          activeAgentId: "generalist",
          workspaceCode: "pusoydn_id",
          gameId: "pusoy",
          adAccountIds: ["act_meta_brl_main"],
          campaignIds: [],
          metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
        }),
      );
    });
    cy.reload();
  });

  it("Case A — agent select routes ?agent=daily_ua_manager", () => {
    cy.intercept("POST", "**/api/v2/agent/chat/stream**").as("send");
    cy.contains("button", "Agents").click();
    cy.contains("Daily UA Manager").parent().contains("button", "Use in chat").click();
    cy.contains("Daily UA Manager"); // chip visible
    cy.get("textarea").type("Tạo brief");
    cy.contains("button", "Send").click();
    cy.wait("@send").its("request").then((req) => {
      expect(req.url).to.include("agent=daily_ua_manager");
      const body = req.body as Record<string, unknown>;
      expect(body.workspace_code).to.eq("pusoydn_id");
      expect(body.game_id).to.eq("pusoy");
      expect(body.ad_account_id).to.eq("act_meta_brl_main");
    });
  });

  it("Case B — scope chips persist + cascade clear", () => {
    cy.contains("Workspace: ").should("be.visible");
    cy.contains("Game: pusoy").should("be.visible");
    cy.reload();
    cy.contains("Workspace: ").should("be.visible");
    cy.contains("Game: pusoy").should("be.visible");

    cy.contains("Workspace: ").parent().find("[aria-label^='Bỏ Workspace']").click();
    cy.contains("Workspace:").should("not.exist");
    cy.contains("Game:").should("not.exist");
    cy.contains("Ad Account:").should("not.exist");
  });

  it("Case C — schedule modal disabled state", () => {
    cy.contains("button", "Agents").click();
    cy.contains("Daily UA Manager").parent().contains("button", "Schedule").click();
    cy.contains("Lập lịch agent").should("be.visible");
    cy.contains("button", "Tạo lịch").should("be.disabled");
    cy.contains("button", "Huỷ").click();
    cy.contains("Lập lịch agent").should("not.exist");
  });
});
```

- [ ] **Step 3: Run Cypress**

```bash
pnpm cypress run --spec cypress/e2e/sprint7-agent-objects.cy.ts
```

Expected: 3 PASS. If selectors don't match the actual rendered DOM (button labels, drawer markup), adjust the selectors — do NOT rewrite the spec.

- [ ] **Step 4: Commit**

```bash
git add cypress/e2e/sprint7-agent-objects.cy.ts
git commit -m "test(global-chat): Sprint 7 cypress smoke for agent + scope + schedule"
```

---

## Task 15: QA Evidence + Linear Handoff

**Files:**
- Create: `docs/qa-evidence/2026-05-10-sprint7/qa-notes.md`

- [ ] **Step 1: Write QA notes file**

Create `docs/qa-evidence/2026-05-10-sprint7/qa-notes.md`:

```markdown
# Sprint 7 — QA Evidence

Branch: develop @ <commit hash from final commit>
Date captured: <YYYY-MM-DD>
QA owner: <name>

## Manual capture checklist

Capture these into this directory and tick boxes:

- [ ] `request-snapshot-daily_ua_manager.json` — DevTools Network → POST /api/v2/agent/chat/stream → copy as JSON. Verify URL contains `?agent=daily_ua_manager`.
- [ ] `request-snapshot-generalist.json` — same, with chip removed. URL must contain `?agent=generalist`.
- [ ] `screenshot-agent-chip.png`
- [ ] `screenshot-context-chips.png` — 4 chip strip with workspace/game/account/campaign filled.
- [ ] `screenshot-discovery-drawer.png`
- [ ] `screenshot-schedule-modal-disabled.png` — submit button greyed, hover tooltip captured.
- [ ] `screenshot-unknown-agent-fallback.png` — trigger by sending with an invalid agent id.

## BE field acceptance verification

For each request snapshot, attach a short note here confirming whether the BE
log of the corresponding agent run shows the new fields being consumed:

- `game_id`: __ (consumed / ignored / unknown)
- `campaign_ids`: __ (consumed / ignored / unknown)
- `metric_window`: __ (consumed / ignored / unknown)

If BE silent-ignores any of these, reference the Linear ticket UA-platforms
created in Step 2 below.

## Open issues found in QA

- 

## Sign-off

Signed-off-by: <PM/QA name>
Date: <YYYY-MM-DD>
```

- [ ] **Step 2: Open Linear ticket**

Open Linear, create new issue in project `UA-platforms`:

- **Title:** `[BE] Sprint 7 follow-up — agent context fields + schedule CRUD`
- **Body:**
  ```markdown
  ## Sprint 7 FE đã ship

  Repo p25002_the_creator branch develop, commit <hash>, MR #<number>.
  Spec: docs/superpowers/specs/2026-05-10-sprint7-agent-object-chat-design.md
  Plan: docs/superpowers/plans/2026-05-10-sprint7-agent-object-chat.md

  ## FE expects BE to accept (priority HIGH)

  Top-level fields FE now sends in `/api/v2/agent/chat/stream` body — confirm BE consumes them and document the filter logic:

  - `workspace_code` (existing ✅)
  - `ad_account_id` (existing ✅)
  - `game_id` (NEW)
  - `campaign_ids` (NEW)
  - `metric_window`: `{ preset: 'yesterday'|'last_7d'|'last_14d'|'last_30d', timezone: string }` (NEW)

  ## FE expects BE to ship Sprint 8 (priority HIGH)

  Schedule CRUD endpoints (BE-04):

  - POST /v1/schedules
  - GET /v1/schedules?agent_id=...
  - PATCH /v1/schedules/{id} (active toggle)
  - DELETE /v1/schedules/{id}

  Body shape FE expects: see ScheduleSpec in `src/lib/types/agent-objects.ts`.

  Scheduled run output (BE-05): recommend writing to chat session inbox with
  role=system + metadata.scheduled_run = { agent_id, run_time, trace_id }.

  ## Sprint 9+ (not blocking)

  - BE-01 dynamic agent catalog endpoint
  - BE-08 trace_id always-on response
  - BE-07 cross-workspace target detection (existing redirect flow holds for now)
  ```
- Replace `<hash>` and `<number>` with actuals.

- [ ] **Step 3: Commit QA notes file**

```bash
git add docs/qa-evidence/2026-05-10-sprint7/qa-notes.md
git commit -m "docs(sprint7): QA evidence skeleton + Linear handoff template"
```

---

## Self-Review Checklist (run before handoff)

- [ ] **Spec coverage:** Each milestone M1–M5 has at least one task above. (M1 = Tasks 4–6; M2 = Tasks 5,7,8; M3 = Tasks 3,9; M4 = Tasks 10,11; M5 = Tasks 14,15.)
- [ ] **No placeholders:** every code block above shows the real code, every command shows the real command. The spec/Linear bodies use angle-bracket placeholders only for runtime values (commit hash, MR number, dates) — those are intentional.
- [ ] **Type consistency:** `AgentId`, `AgentScope`, `MetricWindow`, `AgentDescriptor` defined once in Task 1 and reused everywhere. `setScope` accepts `Partial<AgentScope>` consistently. `respondedByAgentId` is added to `ChatMessage` in Task 5 and consumed in Task 6.
- [ ] **LOC tracker:** after each task commit, run `git diff --shortstat origin/develop...HEAD -- src` and stop + escalate if production diff exceeds **+1500 lines**. Memory rule `feedback_loc_mid_implement_trigger`.
- [ ] **GitNexus impact check:** before editing `use-global-chat-messages.ts` (Task 1, 5), run `gitnexus_impact({target: "useGlobalChatMessages", direction: "upstream"})` per CLAUDE.md project rule. Report blast radius before commit.

---

**End of plan.** After Task 15 commit, push `develop` and run the `release-mr` skill to create the develop→qc MR.
