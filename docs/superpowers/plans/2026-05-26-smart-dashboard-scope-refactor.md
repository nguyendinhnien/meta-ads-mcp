# Smart Dashboard Scope Refactor Implementation Plan

> Superseded note, 2026-05-26: Production debugging showed this plan's original reporter-only source assumption was incomplete. Use `docs/modules/2026-05-26-smart-dashboard-scope-source-of-truth.md` as the current source of truth. Smart Dashboard scope should merge Creator JWT `management`, `/v1/general/data`, and `/v1/workspaces/?limit=9999&position=team`; reporter `/api/v1/auth/me` `cross_workspace_scope` is supplementary, not authoritative by itself.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Smart Dashboard filter ad accounts from BE-provided game-to-workspace scope without widening to unrelated accounts when mapping is missing.

**Architecture:** Treat reporter `/api/v1/auth/me` `cross_workspace_scope.games` as the Smart Dashboard game catalog because deprecated legacy-only games should not appear in this surface. Smart Dashboard resolves ad accounts through one tested helper that returns an explicit status: all accounts, mapped accounts, or missing mapping. Missing mapping must not fallback to all accounts.

**Tech Stack:** Next.js 15, React 19, TypeScript, Vitest, Testing Library, GitNexus.

---

## Current Evidence

- Production JWT grants top-level `manage_games`: `129`, `191`, `479`, `611`; product confirmed `129`, `191`, and `611` are deprecated for Smart Dashboard.
- Production `/api/v1/auth/me` returns `cross_workspace_scope.games` for governance/cross-workspace scope, but only includes `479` among those four top-level games.
- Production `/v1/general/data?force=true` has catalog names for all four games:
  - `129` -> `cacheta_br`
  - `191` -> `cacheta_pt`
  - `479` -> `cachetapro_br`
  - `611` -> `cachetaprogin_us`
- Existing FE adds legacy managed games without `workspace_code` in `V2ScopeProvider`, then `SmartDashboardPage` falls back to all ad accounts when it cannot find workspace mapping.
- GitNexus impact:
  - `SmartDashboardPage`: LOW, no upstream callers found.
  - `V2ScopeProvider`: LOW, no upstream callers found by index, but it is shared by v2 shell UI.
  - `useDashboardApi` in `src/lib/hooks/use-api-smart-dashboard.ts`: LOW, 4 direct consumers/tests, affects `SmartCreativeAnalysis` and `SmartPerformanceDetails`.
  - `normalizeCrossWorkspaceScope`: HIGH, 3 direct callers and many auth layouts. Avoid changing this unless a later backend contract requires it.

## Rules To Preserve

1. Reporter `/api/v1/auth/me` `cross_workspace_scope.games` controls which games Smart Dashboard may show.
2. `cross_workspace_scope.games[].workspace_code` and `workspace_codes` control which workspace owns a game for Smart Dashboard account filtering.
3. A game can be owned by multiple workspaces; all workspace codes must be preserved.
4. A game without workspace mapping is a data-contract gap. The UI must show that gap or disable data fetches; it must not silently send all accounts.
5. Dashboard requests must only send `ad_account_id` values from the resolved Smart Dashboard account list.

## Files

- Create: `src/features/smart-dashboard/scope-resolution.ts`
  - Own Smart Dashboard-specific game-to-account resolution.
  - Return structured status and workspace labels.
- Create: `src/features/smart-dashboard/scope-resolution.test.ts`
  - Unit tests for mapped, multi-workspace, unmapped, and all-game cases.
- Modify: `src/features/smart-dashboard/SmartDashboardPage.tsx`
  - Replace inline `availableAdAccounts` logic with the helper.
  - Pass scope status to child tabs.
- Modify: `src/features/smart-dashboard/components/SmartCreativeAnalysis.tsx`
  - Use resolved scope metadata for tooltip.
  - Skip network calls when selected game has missing workspace mapping.
- Modify: `src/features/smart-dashboard/components/SmartPerformanceDetails.tsx`
  - Same as `SmartCreativeAnalysis`.
- Modify: `src/features/smart-dashboard/components/SmartFilterBar.tsx`
  - Keep game options from JWT-backed `allGameOptions`; do not add workspace mapping logic here.
- Modify: `src/features/smart-dashboard/SmartDashboardPage.test.tsx`
  - Assert no all-account fallback for unmapped games.
- Modify: `src/lib/hooks/use-api-smart-dashboard.test.ts`
  - Assert `scan_all` does not turn an empty selected account list into broad query usage.

## Task 1: Add Smart Dashboard Scope Resolution Helper

**Files:**
- Create: `src/features/smart-dashboard/scope-resolution.ts`
- Create: `src/features/smart-dashboard/scope-resolution.test.ts`

- [ ] **Step 1: Write failing tests**

Add `src/features/smart-dashboard/scope-resolution.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  resolveSmartDashboardAdAccounts,
  getSmartDashboardWorkspaceCodesForGame,
} from "./scope-resolution";

const accountsByWorkspace = {
  WS_A: [{ adAccountId: "ACT_A", label: "Account A" }],
  WS_B: [{ adAccountId: "ACT_B", label: "Account B" }],
  WS_C: [{ adAccountId: "ACT_C", label: "Account C" }],
};

describe("Smart Dashboard scope resolution", () => {
  it("returns all accounts only when no concrete game is selected", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "",
      allGameOptions: [],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("all");
    expect(result.accounts.map((a) => a.id)).toEqual(["ACT_A", "ACT_B", "ACT_C"]);
  });

  it("filters accounts by every workspace that manages the selected game", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "cash.game",
      allGameOptions: [
        {
          game_id: "487",
          app_name: "cash.game",
          scope: "cross_jwt",
          workspace_codes: ["WS_A", "WS_B"],
        },
      ],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("mapped");
    expect(result.workspaceCodes).toEqual(["WS_A", "WS_B"]);
    expect(result.accounts.map((a) => a.id)).toEqual(["ACT_A", "ACT_B"]);
  });

  it("does not fallback to all accounts when game mapping is missing", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "cacheta_br",
      allGameOptions: [
        {
          game_id: "129",
          app_name: "cacheta_br",
          scope: "cross_jwt",
        },
      ],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("missing_mapping");
    expect(result.workspaceCodes).toEqual([]);
    expect(result.accounts).toEqual([]);
  });

  it("dedupes accounts that appear in more than one mapped workspace", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "shared.game",
      allGameOptions: [
        {
          game_id: "777",
          app_name: "shared.game",
          scope: "cross_jwt",
          workspace_code: "WS_A",
          workspace_codes: ["WS_A", "WS_B"],
        },
      ],
      adAccountOptionsByWorkspace: {
        WS_A: [{ adAccountId: "ACT_SHARED", label: "Shared" }],
        WS_B: [{ adAccountId: "ACT_SHARED", label: "Shared" }],
      },
    });

    expect(result.status).toBe("mapped");
    expect(result.accounts).toEqual([{ id: "ACT_SHARED", name: "Shared" }]);
  });

  it("extracts workspace_code and workspace_codes together", () => {
    expect(
      getSmartDashboardWorkspaceCodesForGame({
        gameName: "cash.game",
        allGameOptions: [
          {
            game_id: "487",
            app_name: "cash.game",
            scope: "cross_jwt",
            workspace_code: "WS_A",
            workspace_codes: ["WS_A", "WS_B"],
          },
        ],
      }),
    ).toEqual(["WS_A", "WS_B"]);
  });
});
```

- [ ] **Step 2: Run the failing test**

Run:

```bash
pnpm test src/features/smart-dashboard/scope-resolution.test.ts
```

Expected: FAIL because `scope-resolution.ts` does not exist.

- [ ] **Step 3: Implement the helper**

Create `src/features/smart-dashboard/scope-resolution.ts`:

```ts
import type { CrossWorkspaceGameScope } from "@/lib/types";

type AdAccountOption = {
  adAccountId: string;
  label: string;
};

export type SmartDashboardAdAccount = {
  id: string;
  name: string;
};

export type SmartDashboardAdAccountResolution =
  | {
      status: "all";
      workspaceCodes: string[];
      accounts: SmartDashboardAdAccount[];
    }
  | {
      status: "mapped";
      workspaceCodes: string[];
      accounts: SmartDashboardAdAccount[];
    }
  | {
      status: "missing_mapping";
      workspaceCodes: string[];
      accounts: SmartDashboardAdAccount[];
    };

function dedupeAdAccountsById(accounts: SmartDashboardAdAccount[]): SmartDashboardAdAccount[] {
  const seen = new Set<string>();
  const result: SmartDashboardAdAccount[] = [];
  for (const account of accounts) {
    if (!account.id || seen.has(account.id)) continue;
    seen.add(account.id);
    result.push(account);
  }
  return result;
}

function flattenAllAccounts(
  adAccountOptionsByWorkspace: Record<string, AdAccountOption[]>,
): SmartDashboardAdAccount[] {
  return dedupeAdAccountsById(
    Object.values(adAccountOptionsByWorkspace)
      .flat()
      .map((account) => ({ id: account.adAccountId, name: account.label })),
  );
}

export function getSmartDashboardWorkspaceCodesForGame({
  gameName,
  allGameOptions,
}: {
  gameName: string;
  allGameOptions: CrossWorkspaceGameScope[];
}): string[] {
  const codes = new Set<string>();
  for (const game of allGameOptions) {
    if (game.app_name !== gameName) continue;
    if (game.workspace_code) codes.add(game.workspace_code);
    for (const code of game.workspace_codes ?? []) {
      if (code) codes.add(code);
    }
  }
  return Array.from(codes);
}

export function resolveSmartDashboardAdAccounts({
  gameName,
  allGameOptions,
  adAccountOptionsByWorkspace,
}: {
  gameName: string;
  allGameOptions: CrossWorkspaceGameScope[];
  adAccountOptionsByWorkspace: Record<string, AdAccountOption[]>;
}): SmartDashboardAdAccountResolution {
  if (!gameName || gameName === "All") {
    return {
      status: "all",
      workspaceCodes: [],
      accounts: flattenAllAccounts(adAccountOptionsByWorkspace),
    };
  }

  const workspaceCodes = getSmartDashboardWorkspaceCodesForGame({ gameName, allGameOptions });
  if (workspaceCodes.length === 0) {
    return {
      status: "missing_mapping",
      workspaceCodes: [],
      accounts: [],
    };
  }

  const workspaceSet = new Set(workspaceCodes);
  const accounts = dedupeAdAccountsById(
    Object.entries(adAccountOptionsByWorkspace)
      .filter(([workspaceCode]) => workspaceSet.has(workspaceCode))
      .flatMap(([, workspaceAccounts]) =>
        workspaceAccounts.map((account) => ({
          id: account.adAccountId,
          name: account.label,
        })),
      ),
  );

  return {
    status: "mapped",
    workspaceCodes,
    accounts,
  };
}
```

- [ ] **Step 4: Run test to verify pass**

Run:

```bash
pnpm test src/features/smart-dashboard/scope-resolution.test.ts
```

Expected: PASS.

## Task 2: Replace SmartDashboardPage Inline Account Resolution

**Files:**
- Modify: `src/features/smart-dashboard/SmartDashboardPage.tsx`
- Modify: `src/features/smart-dashboard/SmartDashboardPage.test.tsx`

- [ ] **Step 1: Add failing regression test**

In `src/features/smart-dashboard/SmartDashboardPage.test.tsx`, add:

```ts
it("does not expose all ad accounts when selected game has no workspace mapping", () => {
  window.localStorage.setItem(
    "smart_dashboard_filters_v1",
    JSON.stringify({ game: "cacheta_br", geo: "", platform: "" }),
  );
  v2ScopeMock = {
    ...v2ScopeMock,
    adAccountOptionsByWorkspace: {
      WS_A: [{ adAccountId: "ACT_A", label: "Account A" }],
      WS_B: [{ adAccountId: "ACT_B", label: "Account B" }],
    },
    allGameOptions: [
      {
        game_id: "129",
        app_name: "cacheta_br",
        scope: "cross_jwt",
      },
    ],
  };

  render(<SmartDashboardPage />);

  expect(screen.getByTestId("available-accounts-default").textContent).toBe("");
  expect(screen.getByTestId("selected-accounts-default").textContent).toBe("");
});
```

- [ ] **Step 2: Run the focused failing test**

Run:

```bash
pnpm test src/features/smart-dashboard/SmartDashboardPage.test.tsx
```

Expected: FAIL because current code falls back to all accounts.

- [ ] **Step 3: Replace inline logic**

In `src/features/smart-dashboard/SmartDashboardPage.tsx`:

```ts
import {
  resolveSmartDashboardAdAccounts,
  type SmartDashboardAdAccountResolution,
} from "./scope-resolution";
```

Replace the inline `availableAdAccounts` `useMemo` with:

```ts
const adAccountResolution = useMemo<SmartDashboardAdAccountResolution>(
  () =>
    resolveSmartDashboardAdAccounts({
      gameName: filters.game,
      allGameOptions,
      adAccountOptionsByWorkspace,
    }),
  [adAccountOptionsByWorkspace, allGameOptions, filters.game],
);
const availableAdAccounts = adAccountResolution.accounts;
```

Remove local `dedupeAdAccountsById` from `SmartDashboardPage.tsx` after confirming no other call remains in that file.

- [ ] **Step 4: Pass resolution status to children**

Extend child props:

```tsx
<SmartCreativeAnalysis
  ...
  adAccountResolution={adAccountResolution}
/>

<SmartPerformanceDetails
  ...
  adAccountResolution={adAccountResolution}
/>
```

- [ ] **Step 5: Run focused tests**

Run:

```bash
pnpm test src/features/smart-dashboard/SmartDashboardPage.test.tsx src/features/smart-dashboard/scope-resolution.test.ts
```

Expected: PASS.

## Task 3: Stop Smart Dashboard Fetches When Mapping Is Missing

**Files:**
- Modify: `src/features/smart-dashboard/components/SmartCreativeAnalysis.tsx`
- Modify: `src/features/smart-dashboard/components/SmartPerformanceDetails.tsx`
- Test: `src/features/smart-dashboard/components/SmartCreativeAnalysis.test.tsx`

- [ ] **Step 1: Add prop type**

In both components, import:

```ts
import type { SmartDashboardAdAccountResolution } from "../scope-resolution";
```

For `SmartCreativeAnalysis.tsx`, the relative path may need to be:

```ts
import type { SmartDashboardAdAccountResolution } from "../scope-resolution";
```

For `SmartPerformanceDetails.tsx`, use the same path because both files live in `components/`.

Add to props:

```ts
adAccountResolution: SmartDashboardAdAccountResolution;
```

- [ ] **Step 2: Gate fetch effects**

At the top of each component body:

```ts
const canFetchSmartDashboardData =
  adAccountResolution.status !== "missing_mapping" && selectedAdAccountIds.length > 0;
```

In `SmartPerformanceDetails.tsx`, update the main fetch effect:

```ts
useEffect(() => {
  if (!canFetchSmartDashboardData) {
    setLoading(false);
    setError("Missing workspace mapping for this game.");
    setData(null);
    return;
  }
  let cancelled = false;
  setLoading(true);
  setError(null);
  getUaPerformanceDetailApi(request)
    .then((res) => {
      if (!cancelled) setData(res);
    })
    .catch((err) => {
      if (!cancelled) setError(err?.message ?? "Failed to load performance detail");
    })
    .finally(() => {
      if (!cancelled) setLoading(false);
    });
  return () => {
    cancelled = true;
  };
}, [request, canFetchSmartDashboardData]);
```

Apply the same early return pattern to the daily fetch effect and the equivalent effects in `SmartCreativeAnalysis.tsx`.

- [ ] **Step 3: Disable insight generation when mapping is missing**

Before `generateInsightApi` in `SmartCreativeAnalysis.tsx`:

```ts
if (!canFetchSmartDashboardData) {
  setInsightStatus("error");
  setInsightError("Missing workspace mapping for this game.");
  return;
}
```

- [ ] **Step 4: Add a component test**

In `src/features/smart-dashboard/components/SmartCreativeAnalysis.test.tsx`, add a test using existing mocks:

```ts
it("does not fetch performance data when selected game has no workspace mapping", async () => {
  render(
    <SmartCreativeAnalysis
      filters={{ game: "cacheta_br", geo: "", platform: "", channel: "" }}
      dateRange={{ from: new Date("2026-05-12"), to: new Date("2026-05-26") }}
      availableAdAccounts={[]}
      selectedAdAccountIds={[]}
      onAdAccountsChange={vi.fn()}
      adAccountResolution={{ status: "missing_mapping", workspaceCodes: [], accounts: [] }}
    />,
  );

  expect(getUaPerformanceDetailApiMock).not.toHaveBeenCalled();
  expect(getUaPerformanceDailyApiMock).not.toHaveBeenCalled();
});
```

- [ ] **Step 5: Run tests**

Run:

```bash
pnpm test src/features/smart-dashboard/components/SmartCreativeAnalysis.test.tsx src/features/smart-dashboard/SmartDashboardPage.test.tsx
```

Expected: PASS.

## Task 4: Make Tooltips Use The Same Resolution Metadata

**Files:**
- Modify: `src/features/smart-dashboard/components/SmartCreativeAnalysis.tsx`
- Modify: `src/features/smart-dashboard/components/SmartPerformanceDetails.tsx`

- [ ] **Step 1: Replace tooltip workspace lookup**

Replace the existing `matchingWorkspaces = allGameOptions.filter(...).map((g) => g.workspace_code)` logic with:

```ts
const adAccountTooltipText = useMemo(() => {
  const game = filters.game;
  if (!game || game === "All") {
    return "Hiển thị tất cả tài khoản quảng cáo của tất cả game và workspace.";
  }

  if (adAccountResolution.status === "missing_mapping") {
    return `Chưa có mapping Workspace quản lý game "${game}". Không gửi toàn bộ tài khoản quảng cáo làm dự phòng.`;
  }

  const workspaceLabels = adAccountResolution.workspaceCodes.map((code) => {
    const label = resolveWorkspaceLabel(code);
    return label === code ? code : `${label} (${code})`;
  });

  return (
    `Danh sách tài khoản quảng cáo được lọc theo các Workspace quản lý game "${game}":\n` +
    workspaceLabels.map((label) => `• ${label}`).join("\n")
  );
}, [filters.game, adAccountResolution, resolveWorkspaceLabel]);
```

- [ ] **Step 2: Remove unused `allGameOptions` dependency**

In each component:
- Stop destructuring `allGameOptions` from `useV2Scope()` if it is only used for tooltip text.
- Remove it from dependency arrays.

- [ ] **Step 3: Run targeted tests**

Run:

```bash
pnpm test src/features/smart-dashboard/components/SmartCreativeAnalysis.test.tsx src/features/smart-dashboard/SmartDashboardPage.test.tsx
```

Expected: PASS.

## Task 5: Tighten Smart Dashboard API Hook Tests

**Files:**
- Modify: `src/lib/hooks/use-api-smart-dashboard.test.ts`

- [ ] **Step 1: Add test for empty selected account ids**

Add:

```ts
it("keeps scan_all narrowed when selectedAdAccountIds is empty", async () => {
  const getMock = vi.mocked(axiosInstance.get);
  getMock.mockResolvedValueOnce({ data: { metadata: {}, items: [] } });

  const { result } = renderHook(() =>
    useDashboardApi({ scope: "scan_all", selectedAdAccountIds: [] }),
  );

  await result.current.getUaPerformanceDetailApi({
    app_name: "cacheta_br",
    start_date: "2026-05-12",
    end_date: "2026-05-26",
    target_type: "campaign",
  });

  expect(getMock).toHaveBeenCalledWith(
    expect.stringContaining("/performance"),
    expect.objectContaining({
      params: expect.objectContaining({
        ad_account_id: [],
      }),
    }),
  );
});
```

- [ ] **Step 2: Run hook tests**

Run:

```bash
pnpm test src/lib/hooks/use-api-smart-dashboard.test.ts src/lib/hooks/use-api-smart-dashboard.test.tsx
```

Expected: PASS.

## Task 6: Clean Dead And Misleading Code

**Files:**
- Modify: `src/features/smart-dashboard/SmartDashboardPage.tsx`
- Modify: `src/features/smart-dashboard/components/SmartCreativeAnalysis.tsx`
- Modify: `src/features/smart-dashboard/components/SmartPerformanceDetails.tsx`
- Modify only if unused after previous tasks: `src/features/v2-scope/use-v2-scope.tsx`

- [ ] **Step 1: Remove misleading fallback comment**

Delete this concept from `SmartDashboardPage.tsx`:

```ts
// No game→workspace mapping (legacy games without workspace_code) —
// safest fallback is to keep every option visible so the user isn't
// stranded with an empty chip popover.
```

- [ ] **Step 2: Remove duplicate local account dedupe logic**

After moving dedupe to `scope-resolution.ts`, remove `dedupeAdAccountsById` from `SmartDashboardPage.tsx` if unused.

- [ ] **Step 3: Remove stale comment about `manage_accounts`**

In both Smart Dashboard components, replace comments saying:

```ts
// selectedAdAccountIds flows through useDashboardApi closure into manage_accounts.
```

with:

```ts
// selectedAdAccountIds narrows scan_all dashboard queries through ad_account_id.
```

- [ ] **Step 4: Search for stale Smart Dashboard fallback references**

Run:

```bash
rg -n "safest fallback|manage_accounts|workspace_code\\) —|No game" src/features/smart-dashboard src/lib/hooks/use-api-smart-dashboard.ts
```

Expected: no stale fallback-all wording remains. `manage_accounts` should only remain where it refers to backend compatibility outside this frontend path.

## Task 7: Verification And GitNexus Scope Check

**Files:**
- No source files unless tests reveal a concrete issue.

- [ ] **Step 1: Run focused test suite**

Run:

```bash
pnpm test \
  src/features/smart-dashboard/scope-resolution.test.ts \
  src/features/smart-dashboard/SmartDashboardPage.test.tsx \
  src/features/smart-dashboard/components/SmartCreativeAnalysis.test.tsx \
  src/lib/hooks/use-api-smart-dashboard.test.ts \
  src/lib/hooks/use-api-smart-dashboard.test.tsx
```

Expected: PASS.

- [ ] **Step 2: Run broader tests if focused suite passes**

Run:

```bash
pnpm test src/features/v2-scope/use-v2-scope.test.tsx src/lib/cross-workspace-scope.test.ts
```

Expected: PASS.

- [ ] **Step 3: Run build**

Run:

```bash
pnpm build
```

Expected: PASS.

- [ ] **Step 4: Run GitNexus change detection before commit**

Run GitNexus:

```ts
detect_changes({ repo: "p25002_the_creator", scope: "all" })
```

Expected:
- Changed symbols are limited to Smart Dashboard scope resolution, Smart Dashboard components, and tests.
- No unexpected auth layout or global cross-workspace normalizer impact.

- [ ] **Step 5: Manual production-network validation**

Using the same production JWT shape, validate:

1. Game `cachetapro_br` (`479`) resolves to mapped accounts only.
2. Game `cacheta_br` (`129`) shows missing mapping and sends no broad dashboard request.
3. Tooltip for mapped duplicate workspace games lists every workspace in `workspace_codes`.
4. No request to `/api/v1/dashboard/performance`, `/performance-daily`, or `/insights/generate` includes all 15 accounts for an unmapped game.

## Backend Contract Follow-Up

This frontend refactor prevents unsafe broad queries, but the complete product fix still needs reporter `/api/v1/auth/me` to enrich mapping consistently. The desired contract is one of:

```json
{
  "cross_workspace_scope": {
    "games": [
      {
        "game_id": "479",
        "app_name": "cachetapro_br",
        "scope": "cross_jwt",
        "workspace_codes": [
          "workspace_csduaulfx7f7qiwmdair1jhd5",
          "workspace_xd6ydywv6xk6wgyth9r5wson7"
        ]
      }
    ]
  }
}
```

or repeated rows:

```json
{
  "cross_workspace_scope": {
    "games": [
      {
        "game_id": "479",
        "app_name": "cachetapro_br",
        "scope": "cross_jwt",
        "workspace_code": "workspace_csduaulfx7f7qiwmdair1jhd5"
      },
      {
        "game_id": "479",
        "app_name": "cachetapro_br",
        "scope": "cross_jwt",
        "workspace_code": "workspace_xd6ydywv6xk6wgyth9r5wson7"
      }
    ]
  }
}
```

Do not infer `game -> workspace` from JWT flat lists alone; that loses ownership information.

## Commit Strategy

1. Commit helper and unit tests.
2. Commit `SmartDashboardPage` integration and regression test.
3. Commit component fetch guard and tooltip cleanup.
4. Commit API-hook test and cleanup.

Use GitNexus `detect_changes` before the final commit.
