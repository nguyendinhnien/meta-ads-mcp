# Preview Compact + Composer Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship three A2 post-integration polish features — composer `app_code`/`page_code` pickers (unblocks BE 422), synthetic chat turn after composer submit (welcome collapses + agent has in-history record), and compact preview layout (grouped editable_fields + 1-line risk/audit when green).

**Architecture:** All three features are FE-only extensions on the existing composer + preview pane surfaces. No new routes, no new BE dependencies beyond the already-shipped `/preview/create` contract (app_code + page_code required). Changes ride the existing `NEXT_PUBLIC_PREVIEW_V2_ENABLED` flag since they only render inside V2 variants.

**Tech Stack:** React 19 · Next.js 15 · TypeScript strict · Vitest + @testing-library/react · shadcn-ui components · lucide-react icons.

---

## File Structure

```
src/features/global-chat/
├── preview/
│   ├── ComposerForm.tsx                 [MODIFY — add App + Page selects + type ext]
│   ├── ComposerForm.test.tsx            [MODIFY — assert new fields + payload shape]
│   ├── composer-submit.ts               [MODIFY — buildComposerTurn helper + labels]
│   ├── composer-submit.test.ts          [MODIFY — new helper + labels tests]
│   ├── use-composer-catalog.ts          [MODIFY — expose apps + pages]
│   └── shared/
│       ├── EditableFieldsGroups.tsx     [CREATE — grouped collapsible fields]
│       ├── EditableFieldsGroups.test.tsx[CREATE]
│       ├── PreviewRiskHeatmap.tsx       [MODIFY — compact-when-green branch]
│       ├── PreviewRiskHeatmap.test.tsx  [CREATE — compact vs full render]
│       ├── PreviewAuditFooter.tsx       [MODIFY — single-line layout]
│       └── PreviewAuditFooter.test.tsx  [CREATE — single-line + truncation]
├── ChatPreviewCreate.tsx                [MODIFY — swap to EditableFieldsGroups]
├── ChatPreviewEdit.tsx                  [MODIFY — swap + pass changedPaths]
├── shell/
│   ├── ChatShell.tsx                    [MODIFY — apps/pages wiring + invoke appendMessages]
│   └── ChatPreviewPane.tsx              [MODIFY — pass-through apps/pages props]
└── use-global-chat-messages.ts          [MODIFY — expose appendMessages method]
```

Each file has one clear responsibility; no file reorganization. Existing `ChatPreviewDuplicate` stays on its preserved/adapted/structural tier layout — it doesn't adopt EditableFieldsGroups.

---

## Rollout Order

Feature 3 first (unblocks composer 422), then Feature 1 (low-risk addition), then Feature 2 (visual delta, needs manual smoke per variant).

---

## Feature 3 — Composer App + Page Pickers

### Task 1: Extend ComposerSpec type with app_code + page_code

**Files:**
- Modify: `src/features/global-chat/preview/ComposerForm.tsx:27-40`

- [ ] **Step 1: Add app_code + page_code to the exported ComposerSpec type**

Replace the `ComposerSpec` export with:

```tsx
export type ComposerSpec = {
  game_id: string;
  country_codes: string[];
  objective: string;
  optimization_goal: string;
  adset_daily_budgets: number[];
  // Present + non-empty → CBO mode (campaigns × campaign_daily_budgets
  // fan-out). null / undefined / empty → ABO mode. A2 composer UI only
  // emits ABO; CBO picker lands with future multi-budget UX.
  campaign_daily_budgets?: number[] | null;
  saved_audience_ids: string[];
  creative_pack_ids: string[];
  status: "ACTIVE" | "PAUSED";
  app_code: string;
  page_code: string;
};
```

- [ ] **Step 2: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | head -40`

Expected: errors in `ComposerForm.handleSubmit` (missing app_code/page_code in payload), ComposerForm.test (assertion missing fields), composer-submit.test (spec literal missing fields), ChatShell handleComposerSubmit (spec param passes through — OK since it just forwards). Some or all of these become failing call sites — note them for next tasks.

- [ ] **Step 3: Do NOT commit yet** — landing an orphan type that breaks 3 callers is noisy. Fix through Task 2+3+6+7 first, commit at Task 7.

### Task 2: Expose apps + pages from useComposerCatalog

**Files:**
- Modify: `src/features/global-chat/preview/use-composer-catalog.ts`

- [ ] **Step 1: Extend hook state + return shape**

Replace the top of `use-composer-catalog.ts` with new types and state. Full file (keep existing effect body; add new types + state + computed values at the end):

```ts
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getFbSavedAudiencesApi,
  getListAssetsApi,
  getGeneralDataApi,
  getListWorkspacesApi,
} from "@/lib/api";
import { formatApp, formatCountry, formatGame, formatLimit, formatPage } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type { WorkspaceConfig } from "@/lib/types";

export type ComposerAudience = { id: string; name: string };
export type ComposerCreative = { code: string; name: string };
export type ComposerApp = { code: string; name: string; platform?: string };
export type ComposerPage = { code: string; name: string };

export function useComposerCatalog(workspaceCode: string, adAccountId: string) {
  const { keys, setKeys } = useKeys();
  const [audiences, setAudiences] = useState<ComposerAudience[]>([]);
  const [creatives, setCreatives] = useState<ComposerCreative[]>([]);
  const [audiencesLoading, setAudiencesLoading] = useState(false);
  const [creativesLoading, setCreativesLoading] = useState(false);

  useEffect(() => {
    if (!workspaceCode || !adAccountId) {
      setAudiences([]);
      setCreatives([]);
      setAudiencesLoading(false);
      setCreativesLoading(false);
      return;
    }
    let cancelled = false;

    if (!keys.games?.length || !keys.countries?.length) {
      getGeneralDataApi()
        .then((res) => {
          if (cancelled || res?.result !== "success") return;
          setKeys((prev) => ({
            ...prev,
            apps: res.apps?.map(formatApp) ?? prev.apps,
            pages: res.pages?.map(formatPage) ?? prev.pages,
            countries: res.countries?.map(formatCountry) ?? prev.countries,
            games: res.games?.map(formatGame) ?? prev.games,
            limits: res.limits?.map(formatLimit) ?? prev.limits,
          }));
        })
        .catch(() => {});
    }

    if (keys.workspace?.workspaceCode !== workspaceCode) {
      getListWorkspacesApi({ position: "team", limit: 9999 })
        .then((res) => {
          if (cancelled) return;
          const list: WorkspaceConfig[] = Array.isArray(res?.workspaces) ? res.workspaces : [];
          const active = list.find((w) => w.workspaceCode === workspaceCode);
          if (active) {
            setKeys((prev) => ({ ...prev, workspace: active }));
          }
        })
        .catch(() => {});
    }

    setAudiencesLoading(true);
    getFbSavedAudiencesApi({ workspaceCode, adAccountId })
      .then((res) => {
        if (cancelled) return;
        if (res?.result !== "success") {
          setAudiences([]);
          return;
        }
        const list: unknown[] = Array.isArray(res.saved_audiences) ? res.saved_audiences : [];
        setAudiences(
          list
            .map((item): ComposerAudience | null => {
              const a = item as { id?: string; name?: string };
              return a?.id && a?.name ? { id: a.id, name: a.name } : null;
            })
            .filter((a): a is ComposerAudience => a !== null),
        );
      })
      .catch(() => {
        if (!cancelled) setAudiences([]);
      })
      .finally(() => {
        if (!cancelled) setAudiencesLoading(false);
      });

    setCreativesLoading(true);
    getListAssetsApi({ workspaceCode, adAccountId, limit: 40, view: "shared" })
      .then((res) => {
        if (cancelled) return;
        const items =
          res?.data?.records ??
          res?.data?.items ??
          res?.items ??
          [];
        setCreatives(
          (items as unknown[])
            .map((raw): ComposerCreative | null => {
              const a = raw as { asset_code?: string; assetCode?: string; asset_name?: string; assetName?: string };
              const code = a.asset_code ?? a.assetCode ?? "";
              const name = a.asset_name ?? a.assetName ?? "";
              return code ? { code, name: name || code } : null;
            })
            .filter((c): c is ComposerCreative => c !== null),
        );
      })
      .catch(() => {
        if (!cancelled) setCreatives([]);
      })
      .finally(() => {
        if (!cancelled) setCreativesLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceCode, adAccountId, setKeys]);

  // Apps + pages come from the keys provider that getGeneralDataApi populates
  // above. Workspace filter: BE already scopes /v1/apps and /v1/pages by
  // workspaceCode, so when the records don't carry workspaceCode locally we
  // fall back to the full list (matches tool-mode campaign-creator).
  const apps = useMemo<ComposerApp[]>(() => {
    const source = keys.apps ?? [];
    return source
      .filter((a) => {
        const wc = (a as { workspaceCode?: string }).workspaceCode;
        return !wc || wc === workspaceCode;
      })
      .map((a) => ({
        code: a.appCode,
        name: a.name,
        platform: a.platform,
      }));
  }, [keys.apps, workspaceCode]);

  const pages = useMemo<ComposerPage[]>(() => {
    const source = keys.pages ?? [];
    return source
      .filter((p) => {
        const wc = (p as { workspaceCode?: string }).workspaceCode;
        return !wc || wc === workspaceCode;
      })
      .map((p) => ({
        code: p.pageCode,
        name: p.name,
      }));
  }, [keys.pages, workspaceCode]);

  return { audiences, creatives, apps, pages, audiencesLoading, creativesLoading };
}
```

- [ ] **Step 2: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | head -30`

Expected: ComposerForm errors from Task 1 still present; no new errors from this file.

- [ ] **Step 3: Do NOT commit yet** — wait for Task 7 bundle.

### Task 3: Add App + Page selects to ComposerForm UI

**Files:**
- Modify: `src/features/global-chat/preview/ComposerForm.tsx`

- [ ] **Step 1: Add new props + useState + controls**

Update `Props`:

```tsx
interface Props {
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string }>;
  pages: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  creatives: Array<{ code: string; name: string }>;
  submitting?: boolean;
  audiencesLoading?: boolean;
  creativesLoading?: boolean;
  onSubmit: (spec: ComposerSpec) => void;
  onCancel: () => void;
}
```

Update `ComposerForm` function signature to accept `apps` + `pages`:

```tsx
export function ComposerForm({
  games, countries, apps, pages, audiences, creatives,
  submitting, audiencesLoading, creativesLoading,
  onSubmit, onCancel,
}: Props) {
  const [game, setGame] = useState("");
  const [market, setMarket] = useState("");
  const [appCode, setAppCode] = useState("");
  const [pageCode, setPageCode] = useState("");
  const [optimizationGoal, setOptimizationGoal] = useState<string>(COMPOSER_DEFAULT.optimization_goal);
  const [dailyBudget, setDailyBudget] = useState<number>(COMPOSER_DEFAULT.daily_budget);
  const [audienceId, setAudienceId] = useState("");
  const [creativeRef, setCreativeRef] = useState("");
  const [active, setActive] = useState(true);

  const canSubmit = Boolean(
    game && market && appCode && pageCode && audienceId && creativeRef && dailyBudget > 0,
  );

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      game_id: game,
      country_codes: [market],
      objective: COMPOSER_FIXED_OBJECTIVE,
      optimization_goal: optimizationGoal,
      adset_daily_budgets: [dailyBudget],
      saved_audience_ids: [audienceId],
      creative_pack_ids: [creativeRef],
      status: active ? "ACTIVE" : "PAUSED",
      app_code: appCode,
      page_code: pageCode,
    });
  };
  // …render below
}
```

- [ ] **Step 2: Render App + Page selects between Market and Optimization goal**

Inside the JSX `<div className="space-y-2 text-xs">` block, insert the two new selects immediately after the Market `<div>` (line ~90 of the current file) and before the Optimization goal `<div>`:

```tsx
        <div>
          <Label htmlFor="app-code">App *</Label>
          <select
            id="app-code"
            value={appCode}
            onChange={(e) => setAppCode(e.target.value)}
            disabled={apps.length === 0}
            className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
          >
            <option value="">
              {apps.length === 0 ? "No apps available in this workspace" : "Select app…"}
            </option>
            {apps.map((a) => (
              <option key={a.code} value={a.code}>
                {a.platform ? `${a.name} (${a.platform})` : a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="page-code">Page *</Label>
          <select
            id="page-code"
            value={pageCode}
            onChange={(e) => setPageCode(e.target.value)}
            disabled={pages.length === 0}
            className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
          >
            <option value="">
              {pages.length === 0 ? "No pages available in this workspace" : "Select page…"}
            </option>
            {pages.map((p) => (
              <option key={p.code} value={p.code}>{p.name}</option>
            ))}
          </select>
        </div>
```

- [ ] **Step 3: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | head -30`

Expected: remaining errors only in `ChatPreviewPane.tsx` (ComposerForm props now require apps + pages), `ChatShell.tsx` (same), and test files — fix in Task 4/5/7.

### Task 4: Thread apps + pages through ChatPreviewPane

**Files:**
- Modify: `src/features/global-chat/shell/ChatPreviewPane.tsx`

- [ ] **Step 1: Add props to interface + destructure + pass through**

Read `src/features/global-chat/shell/ChatPreviewPane.tsx`. Find the `Props` interface and extend:

```tsx
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string }>;
  pages: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  creatives: Array<{ code: string; name: string }>;
```

Find the function destructure (starts with `composerOpen, composerSubmitting,`). Add `apps, pages,`:

```tsx
  composerOpen, composerSubmitting, composerAudiencesLoading, composerCreativesLoading, agentActive, games, countries, apps, pages, audiences, creatives,
```

Find the `<ComposerForm>` render and add the two new props (after `creatives={creatives}`):

```tsx
        <ComposerForm
          games={games}
          countries={countries}
          apps={apps}
          pages={pages}
          audiences={audiences}
          creatives={creatives}
          submitting={composerSubmitting}
          audiencesLoading={composerAudiencesLoading}
          creativesLoading={composerCreativesLoading}
          onSubmit={onComposerSubmit}
          onCancel={onComposerClose}
        />
```

Add `apps, pages` to the `variantNode` useMemo dependency array.

- [ ] **Step 2: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | head -20`

Expected: only `ChatShell.tsx` + tests still erroring (ChatShell must supply apps + pages). Fix in Task 5.

### Task 5: Wire apps + pages in ChatShell + include app/page names in labels

**Files:**
- Modify: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 1: Pull apps + pages from the hook + pass down**

Find the `useComposerCatalog` destructure. Update to include apps + pages:

```tsx
  const {
    audiences: composerAudiences,
    creatives: composerCreatives,
    apps: composerApps,
    pages: composerPages,
    audiencesLoading: composerAudiencesLoading,
    creativesLoading: composerCreativesLoading,
  } = useComposerCatalog(workspaceCode, adAccountId);
```

Find the `<ChatPreviewPane>` render. Add `apps={composerApps} pages={composerPages}` immediately after `countries={composerCountries}`:

```tsx
              composerAudiencesLoading={composerAudiencesLoading}
              composerCreativesLoading={composerCreativesLoading}
              agentActive={messages.length > 0}
              games={composerGames}
              countries={composerCountries}
              apps={composerApps}
              pages={composerPages}
              audiences={composerAudiences}
              creatives={composerCreatives}
```

- [ ] **Step 2: Extend labels object in handleComposerSubmit with appName + pageName**

Inside `handleComposerSubmit`, replace the `labels` object with:

```tsx
      const labels = {
        gameName: keys.games?.find((g) => g.appNameID === spec.game_id)?.appName,
        countryName: keys.countries
          ?.filter((c) => spec.country_codes.includes(c.code))
          .map((c) => c.name)
          .join(", "),
        appName: keys.apps?.find((a) => a.appCode === spec.app_code)?.name,
        pageName: keys.pages?.find((p) => p.pageCode === spec.page_code)?.name,
      };
```

- [ ] **Step 3: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | head -20`

Expected: only composer-submit.ts (labels type lacks appName/pageName) + test files still erroring. Fix in Task 6.

### Task 6: Extend deriveComposerIntent to surface App + Page in assumptions

**Files:**
- Modify: `src/features/global-chat/preview/composer-submit.ts:17-49`

- [ ] **Step 1: Write the failing test first**

Edit `src/features/global-chat/preview/composer-submit.test.ts`. Update the `spec` literal (near line 10) to include `app_code` + `page_code`:

```ts
const spec: ComposerSpec = {
  game_id: "103",
  country_codes: ["US"],
  objective: "OUTCOME_APP_PROMOTION",
  optimization_goal: "APP_INSTALLS",
  adset_daily_budgets: [100],
  saved_audience_ids: ["aud_1"],
  creative_pack_ids: ["pack_winter_2026"],
  status: "ACTIVE",
  app_code: "app_xyz",
  page_code: "page_abc",
};
```

Update the first assumptions assertion to include App + Page lines and add a dedicated test verifying they appear:

```ts
  it("builds summary using labels when provided", () => {
    const intent = deriveComposerIntent(spec, {
      gameName: "Hay Day",
      countryName: "United States",
      audienceName: "lookalike_1pct",
      creativeName: "Winter 2026",
      appName: "Hay Day iOS",
      pageName: "Hay Day Official",
    });
    expect(intent.summary).toBe("CREATE campaign OUTCOME_APP_PROMOTION · Hay Day · United States");
    expect(intent.assumptions).toEqual([
      "Adset daily budgets = $100/day",
      "Optimization goal = APP_INSTALLS",
      "App = Hay Day iOS",
      "Page = Hay Day Official",
      "Saved audiences = lookalike_1pct",
      "Creative packs = Winter 2026",
      "Status on create = ACTIVE",
    ]);
  });

  it("falls back to raw IDs when labels missing", () => {
    const intent = deriveComposerIntent(spec);
    expect(intent.summary).toBe("CREATE campaign OUTCOME_APP_PROMOTION · 103 · US");
    expect(intent.assumptions).toContain("App = app_xyz");
    expect(intent.assumptions).toContain("Page = page_abc");
  });
```

Delete the old `falls back to raw IDs when labels missing` test (it gets replaced by the new one above).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/composer-submit.test.ts 2>&1 | tail -25`

Expected: FAIL — new assumptions lines not produced by current `deriveComposerIntent`.

- [ ] **Step 3: Extend ComposerLabels + deriveComposerIntent**

Edit `src/features/global-chat/preview/composer-submit.ts`. Replace `ComposerLabels` type:

```ts
export type ComposerLabels = {
  gameName?: string;
  countryName?: string;
  audienceName?: string;
  creativeName?: string;
  appName?: string;
  pageName?: string;
};
```

Replace `deriveComposerIntent` body:

```ts
export function deriveComposerIntent(spec: ComposerSpec, labels: ComposerLabels = {}): ComposerIntent {
  const gameLabel = labels.gameName ?? spec.game_id;
  const countryLabel = labels.countryName ?? spec.country_codes.join(", ");
  const audienceLabel = labels.audienceName ?? spec.saved_audience_ids.join(", ");
  const creativeLabel = labels.creativeName ?? spec.creative_pack_ids.join(", ");
  const appLabel = labels.appName ?? spec.app_code;
  const pageLabel = labels.pageName ?? spec.page_code;
  const budgetLabel = spec.adset_daily_budgets.map((b) => `$${b}`).join(", ");
  const summary = `CREATE campaign ${spec.objective} · ${gameLabel} · ${countryLabel}`;
  const cboSuffix =
    spec.campaign_daily_budgets && spec.campaign_daily_budgets.length > 0
      ? ` · CBO ${spec.campaign_daily_budgets.map((b) => `$${b}`).join(", ")}`
      : "";
  const assumptions = [
    `Adset daily budgets = ${budgetLabel}/day${cboSuffix}`,
    `Optimization goal = ${spec.optimization_goal}`,
    `App = ${appLabel}`,
    `Page = ${pageLabel}`,
    `Saved audiences = ${audienceLabel}`,
    `Creative packs = ${creativeLabel}`,
    `Status on create = ${spec.status}`,
  ];
  return { summary, assumptions };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/composer-submit.test.ts 2>&1 | tail -15`

Expected: all composer-submit tests pass.

### Task 7: Update ComposerForm test coverage + bundle commit for Feature 3

**Files:**
- Modify: `src/features/global-chat/preview/ComposerForm.test.tsx`

- [ ] **Step 1: Update test fixtures to supply apps + pages + update assertions**

Replace the top of the test file through the `describe("ComposerForm", ...)` opener:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComposerForm } from "./ComposerForm";

const sampleGames = [{ id: "103", name: "Hay Day" }];
const sampleCountries = [{ code: "US", name: "United States" }, { code: "UK", name: "United Kingdom" }];
const sampleApps = [
  { code: "app_xyz", name: "Hay Day", platform: "iOS" },
  { code: "app_abc", name: "Hay Day Android", platform: "Android" },
];
const samplePages = [{ code: "page_abc", name: "Hay Day Official" }];
const sampleAudiences = [{ id: "aud_1", name: "lookalike_1pct" }];
const sampleCreatives = [{ code: "pack_winter_2026", name: "Winter 2026" }];
```

Update every `<ComposerForm ... />` call in the file to include `apps={sampleApps} pages={samplePages}` in the props.

Replace the "renders 7 visible fields" test with:

```tsx
  it("renders 9 visible fields (objective hardcoded, not shown)", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/app \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/page \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/daily budget/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/saved audience/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/creative pack/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });
```

Update the "submit fires onSubmit with collected payload" test to additionally fire change events on App + Page, and expand the payload assertion:

```tsx
  it("submit fires onSubmit with collected payload when filled", () => {
    const onSubmit = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/creative pack/i), { target: { value: "pack_winter_2026" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    const btn = screen.getByRole("button", { name: /build preview/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      game_id: "103",
      country_codes: ["US"],
      objective: "OUTCOME_APP_PROMOTION",
      adset_daily_budgets: [100],
      saved_audience_ids: ["aud_1"],
      creative_pack_ids: ["pack_winter_2026"],
      status: "ACTIVE",
      app_code: "app_xyz",
      page_code: "page_abc",
    }));
  });
```

Add a dedicated test that Build preview stays disabled until both App + Page are selected:

```tsx
  it("Build preview stays disabled until app_code + page_code filled", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/creative pack/i), { target: { value: "pack_winter_2026" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    expect(screen.getByRole("button", { name: /build preview/i })).not.toBeDisabled();
  });
```

- [ ] **Step 2: Run typecheck + tests**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | tail -10 && npm run test -- --run 2>&1 | tail -10`

Expected: typecheck clean; full test suite passes.

- [ ] **Step 3: Commit Feature 3 bundle**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/ComposerForm.tsx \
        src/features/global-chat/preview/ComposerForm.test.tsx \
        src/features/global-chat/preview/use-composer-catalog.ts \
        src/features/global-chat/preview/composer-submit.ts \
        src/features/global-chat/preview/composer-submit.test.ts \
        src/features/global-chat/shell/ChatShell.tsx \
        src/features/global-chat/shell/ChatPreviewPane.tsx
git commit -m "feat(composer): add required app_code + page_code pickers (BE contract A2.6)"
```

---

## Feature 1 — Synthetic Chat Turn After Composer Submit

### Task 8: Add buildComposerTurn helper (pure) + tests

**Files:**
- Modify: `src/features/global-chat/preview/composer-submit.ts` (append)
- Modify: `src/features/global-chat/preview/composer-submit.test.ts` (append)

- [ ] **Step 1: Write the failing test**

Append to `src/features/global-chat/preview/composer-submit.test.ts`:

```ts
import type { ChatMessage } from "../chat-types";
import { buildComposerTurn } from "./composer-submit";

describe("buildComposerTurn", () => {
  it("produces a user + assistant pair with non-streaming flags", () => {
    const turn = buildComposerTurn(spec, {
      gameName: "Hay Day",
      countryName: "United States",
      appName: "Hay Day iOS",
      pageName: "Hay Day Official",
      audienceName: "lookalike_1pct",
      creativeName: "Winter 2026",
    }, "art_abc123");
    expect(turn.user.role).toBe("user");
    expect(turn.assistant.role).toBe("assistant");
    expect(turn.user.isStreaming).toBe(false);
    expect(turn.assistant.isStreaming).toBe(false);
  });

  it("user bubble first line is the title summary and bullet lines cover all spec fields", () => {
    const turn = buildComposerTurn(spec, {
      gameName: "Hay Day",
      countryName: "United States",
    }, "art_abc123");
    const lines = turn.user.content.split("\n");
    expect(lines[0]).toBe("Composer · CREATE · Hay Day · United States · $100/day");
    const joined = lines.join("\n");
    expect(joined).toContain("- Game: Hay Day (103)");
    expect(joined).toContain("- Market: United States");
    expect(joined).toContain("- App: app_xyz");
    expect(joined).toContain("- Page: page_abc");
    expect(joined).toContain("- Objective: OUTCOME_APP_PROMOTION");
    expect(joined).toContain("- Optimization: APP_INSTALLS");
    expect(joined).toContain("- Adset budgets: $100/day");
    expect(joined).toContain("- Audiences: aud_1");
    expect(joined).toContain("- Creatives: pack_winter_2026");
    expect(joined).toContain("- Status: ACTIVE");
  });

  it("assistant bubble contains the artifact id and a follow-up invitation", () => {
    const turn = buildComposerTurn(spec, {}, "art_xyz999");
    expect(turn.assistant.content).toContain("art_xyz999");
    expect(turn.assistant.content).toMatch(/chỉnh gì|hỏi thêm/);
  });

  it("joins multi-value arrays with comma in bullets", () => {
    const multi: typeof spec = { ...spec, country_codes: ["US", "UK"], adset_daily_budgets: [50, 100] };
    const turn = buildComposerTurn(multi, {}, "art_m");
    expect(turn.user.content).toContain("- Market: US, UK");
    expect(turn.user.content).toContain("- Adset budgets: $50, $100/day");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/composer-submit.test.ts 2>&1 | tail -15`

Expected: FAIL — `buildComposerTurn` is not exported.

- [ ] **Step 3: Implement buildComposerTurn**

Append to the end of `src/features/global-chat/preview/composer-submit.ts` (after `artifactOutToPayload`):

```ts
import type { ChatMessage } from "../chat-types";

export type ComposerTurn = {
  user: ChatMessage;
  assistant: ChatMessage;
};

/**
 * Build a synthetic user+assistant message pair that reflects a completed
 * composer submit into the chat thread. Keeps the chat pane from sticking
 * on Welcome state and gives the agent an in-history record for any
 * follow-up turn.
 */
export function buildComposerTurn(
  spec: ComposerSpec,
  labels: ComposerLabels,
  artifactId: string,
): ComposerTurn {
  const gameLabel = labels.gameName ?? spec.game_id;
  const countryLabel = labels.countryName ?? spec.country_codes.join(", ");
  const appLabel = labels.appName ?? spec.app_code;
  const pageLabel = labels.pageName ?? spec.page_code;
  const audienceLabel = labels.audienceName ?? spec.saved_audience_ids.join(", ");
  const creativeLabel = labels.creativeName ?? spec.creative_pack_ids.join(", ");
  const budgetLabel = spec.adset_daily_budgets.map((b) => `$${b}`).join(", ");

  const firstLine = `Composer · CREATE · ${gameLabel} · ${countryLabel} · ${budgetLabel}/day`;
  const bullets = [
    `- Game: ${gameLabel} (${spec.game_id})`,
    `- Market: ${countryLabel}`,
    `- App: ${appLabel}`,
    `- Page: ${pageLabel}`,
    `- Objective: ${spec.objective}`,
    `- Optimization: ${spec.optimization_goal}`,
    `- Adset budgets: ${budgetLabel}/day`,
    `- Audiences: ${audienceLabel}`,
    `- Creatives: ${creativeLabel}`,
    `- Status: ${spec.status}`,
  ];
  const userContent = [firstLine, ...bullets].join("\n");

  const user: ChatMessage = {
    role: "user",
    content: userContent,
    isStreaming: false,
  };
  const assistant: ChatMessage = {
    role: "assistant",
    content: `Đã build preview \`${artifactId}\`. Anh muốn chỉnh gì hoặc hỏi thêm về preview này không?`,
    isStreaming: false,
  };
  return { user, assistant };
}
```

Move the `import type { ChatMessage }` to the top of the file with the other imports (don't leave it mid-file).

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/composer-submit.test.ts 2>&1 | tail -10`

Expected: all composer-submit tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/composer-submit.ts src/features/global-chat/preview/composer-submit.test.ts
git commit -m "feat(composer): add buildComposerTurn pure helper for synthetic chat pair"
```

### Task 9: Expose appendMessages from useGlobalChatMessages hook

**Files:**
- Modify: `src/features/global-chat/use-global-chat-messages.ts`

- [ ] **Step 1: Add appendMessages useCallback + return it**

Read `src/features/global-chat/use-global-chat-messages.ts` around line 395-400. Right before the existing `const abort = useCallback(...)` block, add:

```tsx
  const appendMessages = useCallback((msgs: ChatMessage[]) => {
    if (msgs.length === 0) return;
    setMessages((prev) => [...prev, ...msgs]);
  }, []);
```

Update the return statement (currently at line 400):

```tsx
  return { messages, isStreaming, sendMessage, sendConfirmMessage, sendClarificationResponse, clearSession, abort, appendMessages };
```

- [ ] **Step 2: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | tail -5`

Expected: clean.

- [ ] **Step 3: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/use-global-chat-messages.ts
git commit -m "feat(chat): expose appendMessages from useGlobalChatMessages for synthetic turns"
```

### Task 10: Session title backfill uses first line only

**Files:**
- Modify: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 1: Update the prevActiveRef effect**

Find the block in `ChatShell.tsx` (search for `if (prevSession.title === "New chat")`). Replace the `queueMicrotask(() => updateSessionTitle(...))` line with a first-line-aware slice:

```tsx
    if (prevSession.title === "New chat") {
      const firstUser = prevMessages.find((m) => m.role === "user");
      if (firstUser?.content) {
        const firstLine = firstUser.content.split("\n", 1)[0];
        queueMicrotask(() => updateSessionTitle(prev, firstLine.slice(0, 40)));
      }
    }
```

- [ ] **Step 2: Typecheck**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | tail -5`

Expected: clean.

- [ ] **Step 3: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/shell/ChatShell.tsx
git commit -m "refactor(chat): session title backfill reads first line only so multi-line user bubble doesn't pollute sidebar"
```

### Task 11: Invoke appendMessages inside ChatShell.handleComposerSubmit

**Files:**
- Modify: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 1: Import buildComposerTurn + pull appendMessages from hook**

Edit the existing imports block in `ChatShell.tsx`. Ensure `buildComposerTurn` is imported from `../preview/composer-submit`:

```tsx
import { artifactOutToPayload, buildComposerCreateBody, buildComposerTurn, submitComposerCreate } from "../preview/composer-submit";
```

Find the hook destructure `const { messages, isStreaming, sendMessage, ... } = useGlobalChatMessages(...)`. Add `appendMessages`:

```tsx
  const {
    messages, isStreaming, sendMessage, sendConfirmMessage,
    sendClarificationResponse, clearSession, abort, appendMessages,
  } = useGlobalChatMessages({
```

- [ ] **Step 2: Append synthetic turn after successful upsert**

Inside `handleComposerSubmit`, right after the line `setActivePreviewId(payload.previewId);`, insert:

```tsx
      const turn = buildComposerTurn(spec, labels, payload.previewId);
      appendMessages([turn.user, turn.assistant]);
```

- [ ] **Step 3: Run tests to catch regressions**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | tail -5 && npm run test -- --run 2>&1 | tail -10`

Expected: clean + all tests pass.

- [ ] **Step 4: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/shell/ChatShell.tsx
git commit -m "feat(chat): inject synthetic user+assistant turn after composer submit"
```

---

## Feature 2 — Compact Preview Layout

### Task 12: Create EditableFieldsGroups component + unit tests

**Files:**
- Create: `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx`
- Create: `src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EditableFieldsGroups } from "./EditableFieldsGroups";
import type { EditableFieldSpec } from "../../global-chat-contract";

function field(partial: Partial<EditableFieldSpec> = {}): EditableFieldSpec {
  return {
    edit_widget: "text",
    agent_suggested_value: "default",
    ...partial,
  };
}

const noop = () => {};

describe("EditableFieldsGroups", () => {
  it("groups fields by path prefix — campaigns/adsets/ads", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number" }),
          "adsets[0].daily_budget": field({ edit_widget: "number" }),
          "adsets[0].status": field({ edit_widget: "toggle" }),
          "ads[0].creative_ref": field({ edit_widget: "text" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText(/Campaign\s+·\s+1 field/i)).toBeInTheDocument();
    expect(screen.getByText(/Adsets\s+·\s+2 fields/i)).toBeInTheDocument();
    expect(screen.getByText(/Ads\s+·\s+1 field/i)).toBeInTheDocument();
  });

  it("Campaign group is expanded by default; Adsets + Ads collapsed", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number" }),
          "adsets[0].status": field({ edit_widget: "toggle" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // Campaign field visible (widget rendered)
    expect(screen.getByText("campaigns[0].daily_budget")).toBeInTheDocument();
    // Adsets group collapsed — label present but child path not rendered
    expect(screen.queryByText("adsets[0].status")).not.toBeInTheDocument();
  });

  it("click group header toggles expansion", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].status": field({ edit_widget: "toggle" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText("adsets[0].status")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Adsets/i }));
    expect(screen.getByText("adsets[0].status")).toBeInTheDocument();
  });

  it("auto_generated fields hide behind reveal footer", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number" }),
          "campaigns[0].name": field({
            edit_widget: "locked_display",
            lock_reason: "auto_generated",
            locked_display_current: "auto-gen-name-xxx",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText("campaigns[0].name")).not.toBeInTheDocument();
    const reveal = screen.getByRole("button", { name: /1 auto-generated field/i });
    fireEvent.click(reveal);
    expect(screen.getByText("campaigns[0].name")).toBeInTheDocument();
  });

  it("edit_via_chat + structural_field remain visible in main list (not auto-collapsed)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].budget": field({
            edit_widget: "locked_display",
            lock_reason: "edit_via_chat",
            locked_display_current: "$50",
          }),
          "campaigns[0].objective": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "OUTCOME_APP_PROMOTION",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("campaigns[0].budget")).toBeInTheDocument();
    expect(screen.getByText("campaigns[0].objective")).toBeInTheDocument();
  });

  it("renders DiffDisplay for paths listed in changedPaths prop", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({
            edit_widget: "number",
            current_value: 80,
            agent_suggested_value: 50,
          }),
        }}
        fieldErrors={{}}
        changedPaths={["campaigns[0].daily_budget"]}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // DiffDisplay renders "50 → 80" pattern (before arrow after). Use role-less text match.
    expect(screen.getByText(/50/)).toBeInTheDocument();
    expect(screen.getByText(/80/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx 2>&1 | tail -10`

Expected: FAIL with "EditableFieldsGroups" module not found.

- [ ] **Step 3: Implement EditableFieldsGroups**

Create `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx`:

```tsx
"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldWidgetRenderer } from "../widgets/FieldWidgetRenderer";
import { DiffDisplay } from "./DiffDisplay";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";

type GroupKey = "campaigns" | "adsets" | "ads" | "other";

interface Props {
  fields: Record<FieldPath, EditableFieldSpec>;
  fieldErrors: Record<FieldPath, string | undefined>;
  changedPaths?: string[];
  onEdit: (path: FieldPath, value: unknown) => void;
  onReset: (path: FieldPath) => void;
  onLockedClick: (path: FieldPath) => void;
}

type Row = { path: FieldPath; spec: EditableFieldSpec };

const GROUP_LABELS: Record<GroupKey, string> = {
  campaigns: "Campaign",
  adsets: "Adsets",
  ads: "Ads",
  other: "Other",
};

// Campaign open by default; other groups collapsed to save pane space.
const DEFAULT_OPEN: Record<GroupKey, boolean> = {
  campaigns: true,
  adsets: false,
  ads: false,
  other: false,
};

function groupOf(path: FieldPath): GroupKey {
  if (path.startsWith("campaigns")) return "campaigns";
  if (path.startsWith("adsets")) return "adsets";
  if (path.startsWith("ads")) return "ads";
  return "other";
}

export function EditableFieldsGroups({
  fields, fieldErrors, changedPaths, onEdit, onReset, onLockedClick,
}: Props) {
  const [open, setOpen] = useState<Record<GroupKey, boolean>>(DEFAULT_OPEN);
  const [revealAuto, setRevealAuto] = useState<Record<GroupKey, boolean>>({
    campaigns: false, adsets: false, ads: false, other: false,
  });

  const entries = Object.entries(fields) as [FieldPath, EditableFieldSpec][];
  const changed = new Set(changedPaths ?? []);

  const buckets: Record<GroupKey, { main: Row[]; auto: Row[] }> = {
    campaigns: { main: [], auto: [] },
    adsets: { main: [], auto: [] },
    ads: { main: [], auto: [] },
    other: { main: [], auto: [] },
  };

  for (const [path, spec] of entries) {
    const g = groupOf(path);
    if (spec.lock_reason === "auto_generated") buckets[g].auto.push({ path, spec });
    else buckets[g].main.push({ path, spec });
  }

  const groupKeys: GroupKey[] = ["campaigns", "adsets", "ads", "other"];

  return (
    <div className="space-y-2">
      {groupKeys.map((g) => {
        const bucket = buckets[g];
        const total = bucket.main.length + bucket.auto.length;
        if (total === 0) return null;
        const isOpen = open[g];
        const ChevronIcon = isOpen ? ChevronDownIcon : ChevronRightIcon;
        return (
          <section key={g} className="rounded-md border">
            <button
              type="button"
              onClick={() => setOpen((prev) => ({ ...prev, [g]: !prev[g] }))}
              className="flex w-full items-center gap-2 border-b px-2 py-1.5 text-xs font-semibold uppercase tracking-wider"
            >
              <ChevronIcon className="h-3.5 w-3.5" />
              <span>{GROUP_LABELS[g]}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {bucket.main.length} field{bucket.main.length === 1 ? "" : "s"}
              </span>
            </button>
            {isOpen ? (
              <div className="space-y-2 p-2">
                {bucket.main.map(({ path, spec }) => (
                  <div key={path}>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                    {changed.has(path) ? (
                      <DiffDisplay
                        before={String(spec.agent_suggested_value ?? "")}
                        after={String(spec.current_value ?? "")}
                      />
                    ) : (
                      <FieldWidgetRenderer
                        path={path}
                        spec={spec}
                        error={fieldErrors[path]}
                        onEdit={onEdit}
                        onReset={onReset}
                        onLockedClick={onLockedClick}
                      />
                    )}
                  </div>
                ))}
                {bucket.auto.length > 0 ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setRevealAuto((prev) => ({ ...prev, [g]: !prev[g] }))}
                      className={cn(
                        "text-[10px] italic text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {revealAuto[g]
                        ? `Hide ${bucket.auto.length} auto-generated field${bucket.auto.length === 1 ? "" : "s"}`
                        : `${bucket.auto.length} auto-generated field${bucket.auto.length === 1 ? "" : "s"} (click to reveal)`}
                    </button>
                    {revealAuto[g] ? (
                      <div className="mt-1 space-y-2 rounded bg-muted/30 p-2">
                        {bucket.auto.map(({ path, spec }) => (
                          <div key={path}>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                            <FieldWidgetRenderer
                              path={path}
                              spec={spec}
                              error={fieldErrors[path]}
                              onEdit={onEdit}
                              onReset={onReset}
                              onLockedClick={onLockedClick}
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx 2>&1 | tail -15`

Expected: all 6 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/shared/EditableFieldsGroups.tsx src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx
git commit -m "feat(preview): add EditableFieldsGroups — collapsible groups + auto_generated reveal"
```

### Task 13: Swap ChatPreviewCreate to use EditableFieldsGroups

**Files:**
- Modify: `src/features/global-chat/preview/ChatPreviewCreate.tsx:78-95`

- [ ] **Step 1: Import EditableFieldsGroups**

Add to the imports block at the top of `ChatPreviewCreate.tsx`:

```tsx
import { EditableFieldsGroups } from "./shared/EditableFieldsGroups";
```

Remove the now-unused `FieldWidgetRenderer` import (the workspace branch no longer uses it directly; `EditableFieldsGroups` owns it):

```tsx
// delete:  import { FieldWidgetRenderer } from "./widgets/FieldWidgetRenderer";
```

- [ ] **Step 2: Replace the editable_fields map block with EditableFieldsGroups**

Find the block inside `V2Create` that starts with `{bundle.editable_fields ? (` and ends with the closing `) : null}`. Replace it with:

```tsx
        {bundle.editable_fields ? (
          <EditableFieldsGroups
            fields={bundle.editable_fields}
            fieldErrors={previewState.fieldErrors}
            onEdit={previewState.editField}
            onReset={previewState.resetField}
            onLockedClick={() => {/* A3 wires StructuralChangeDialog */}}
          />
        ) : null}
```

- [ ] **Step 3: Typecheck + tests**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | tail -5 && npm run test -- --run 2>&1 | tail -10`

Expected: clean + all tests pass.

- [ ] **Step 4: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/ChatPreviewCreate.tsx
git commit -m "refactor(preview): ChatPreviewCreate renders editable fields via EditableFieldsGroups"
```

### Task 14: Swap ChatPreviewEdit to use EditableFieldsGroups with changedPaths

**Files:**
- Modify: `src/features/global-chat/preview/ChatPreviewEdit.tsx`

- [ ] **Step 1: Import EditableFieldsGroups + remove FieldWidgetRenderer / DiffDisplay imports if the loop is the only consumer**

Add import:

```tsx
import { EditableFieldsGroups } from "./shared/EditableFieldsGroups";
```

If `FieldWidgetRenderer` and `DiffDisplay` are only used inside the editable_fields map in `ChatPreviewEdit.tsx`, remove both imports (EditableFieldsGroups owns them).

- [ ] **Step 2: Replace the map block with EditableFieldsGroups**

Find the block inside `V2Edit` that builds `<div className="space-y-2">` with `Object.entries(bundle.editable_fields).map(([path, spec]) => {` + DiffDisplay/FieldWidgetRenderer switch. Replace with:

```tsx
        {bundle.editable_fields ? (
          <EditableFieldsGroups
            fields={bundle.editable_fields}
            fieldErrors={previewState.fieldErrors}
            changedPaths={changed}
            onEdit={previewState.editField}
            onReset={previewState.resetField}
            onLockedClick={() => {/* A3 */}}
          />
        ) : null}
```

- [ ] **Step 3: Typecheck + tests**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npx tsc --noEmit 2>&1 | tail -5 && npm run test -- --run 2>&1 | tail -10`

Expected: clean + all tests pass.

- [ ] **Step 4: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/ChatPreviewEdit.tsx
git commit -m "refactor(preview): ChatPreviewEdit renders editable fields via EditableFieldsGroups"
```

### Task 15: PreviewRiskHeatmap compact render when all-green

**Files:**
- Modify: `src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx`
- Create: `src/features/global-chat/preview/shared/PreviewRiskHeatmap.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/features/global-chat/preview/shared/PreviewRiskHeatmap.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewRiskHeatmap } from "./PreviewRiskHeatmap";
import type { CampaignManageRiskSummaryEvent } from "../../global-chat-contract";

function risk(partial: Partial<CampaignManageRiskSummaryEvent> = {}): CampaignManageRiskSummaryEvent {
  return {
    kind: "risk_summary",
    preview_id: "cmp_test",
    auto_run_eligible: true,
    blocked_reasons: [],
    warnings: [],
    drift_status: "clean",
    threshold_profile: "conservative",
    totals: { campaigns: 1, adsets: 1, ads: 3 },
    ...partial,
  };
}

describe("PreviewRiskHeatmap", () => {
  it("renders compact strip when blocked_reasons + warnings are both empty", () => {
    render(<PreviewRiskHeatmap riskSummary={risk()} />);
    expect(screen.getByText(/Validation pass/)).toBeInTheDocument();
    expect(screen.getByText(/1 campaign/)).toBeInTheDocument();
    expect(screen.getByText(/drift: clean/i)).toBeInTheDocument();
    // Full-card "Risk Assessment" header absent in compact mode
    expect(screen.queryByText(/Risk Assessment/i)).not.toBeInTheDocument();
  });

  it("renders compact strip when blocked_reasons only contains manual_confirm_required", () => {
    render(<PreviewRiskHeatmap riskSummary={risk({ blocked_reasons: ["manual_confirm_required"] })} />);
    expect(screen.getByText(/Validation pass/)).toBeInTheDocument();
    expect(screen.queryByText(/Risk Assessment/i)).not.toBeInTheDocument();
  });

  it("renders full card when a RED reason is present", () => {
    render(<PreviewRiskHeatmap riskSummary={risk({ blocked_reasons: ["objective_change"] })} />);
    expect(screen.getByText(/Risk Assessment/i)).toBeInTheDocument();
  });

  it("renders full card when warnings are present", () => {
    render(<PreviewRiskHeatmap riskSummary={risk({ warnings: ["threshold_exceeded"] })} />);
    expect(screen.getByText(/Risk Assessment/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/shared/PreviewRiskHeatmap.test.tsx 2>&1 | tail -15`

Expected: FAIL — current heatmap always renders `Risk Assessment` card.

- [ ] **Step 3: Add compact-branch to PreviewRiskHeatmap**

Edit `src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx`. Just before the existing full-card return (`return ( <section ...`), insert:

```tsx
  const onlyManualConfirm =
    reasons.length === 0 ||
    (reasons.length === 1 && reasons[0] === "manual_confirm_required");
  if (onlyManualConfirm && warnings.length === 0) {
    const driftLabel = formatLabel(riskSummary.drift_status);
    return (
      <div className="flex items-center gap-2 rounded-md border bg-background/70 px-3 py-2 text-xs">
        <span>{SEVERITY_EMOJI.green}</span>
        <span className="font-medium">Validation pass</span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">{totals.campaigns} campaign{totals.campaigns === 1 ? "" : "s"}</span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">{totals.adsets} adset{totals.adsets === 1 ? "" : "s"}</span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">{totals.ads} ad{totals.ads === 1 ? "" : "s"}</span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">drift: {driftLabel}</span>
      </div>
    );
  }
```

Make sure `const allGreen = reasons.length === 0;` is kept (the full branch still uses it).

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/shared/PreviewRiskHeatmap.test.tsx 2>&1 | tail -10`

Expected: all 4 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx src/features/global-chat/preview/shared/PreviewRiskHeatmap.test.tsx
git commit -m "feat(preview): PreviewRiskHeatmap renders compact strip when all-green"
```

### Task 16: PreviewAuditFooter single-line layout

**Files:**
- Modify: `src/features/global-chat/preview/shared/PreviewAuditFooter.tsx`
- Create: `src/features/global-chat/preview/shared/PreviewAuditFooter.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/features/global-chat/preview/shared/PreviewAuditFooter.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewAuditFooter } from "./PreviewAuditFooter";

describe("PreviewAuditFooter", () => {
  it("renders a single-line row with previewId, TTL, fingerprint, revision", () => {
    render(
      <PreviewAuditFooter
        previewId="art_8b30130ac438452ab92e298c"
        ttlSeconds={1800}
        fingerprint="4f3a2c1b9d8e7f60a5b4c3d2e1f0a9b8"
        revision={0}
      />,
    );
    // One row container — we assert presence of truncated previewId + rev indicator.
    expect(screen.getByText(/art_8b30130ac438/)).toBeInTheDocument();
    expect(screen.getByText(/fp 4f3a2c1b/)).toBeInTheDocument();
    expect(screen.getByText(/rev 0/)).toBeInTheDocument();
  });

  it("truncates long previewId + fingerprint with title for full on hover", () => {
    const longId = "art_8b30130ac438452ab92e298cFFFFFFFFFFFFFFFFFFFFFFFFFF";
    const { container } = render(
      <PreviewAuditFooter
        previewId={longId}
        ttlSeconds={1800}
        fingerprint="4f3a2c1b9d8e7f60"
        revision={0}
      />,
    );
    const idSpan = container.querySelector(`[title="${longId}"]`);
    expect(idSpan).not.toBeNull();
  });

  it("renders parent line in the same row when parentPreviewId set", () => {
    render(
      <PreviewAuditFooter
        previewId="art_xxx"
        ttlSeconds={1800}
        revision={1}
        parentPreviewId="art_parent_000"
      />,
    );
    expect(screen.getByText(/parent art_parent/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/shared/PreviewAuditFooter.test.tsx 2>&1 | tail -15`

Expected: FAIL — current 3-row layout doesn't match the one-line assertions.

- [ ] **Step 3: Replace PreviewAuditFooter with single-line layout**

Replace the full contents of `src/features/global-chat/preview/shared/PreviewAuditFooter.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCwIcon } from "lucide-react";

interface Props {
  previewId: string;
  ttlSeconds?: number;
  fingerprint?: string;
  sourceTurnIndex?: number;
  revision?: number;
  parentPreviewId?: string | null;
  onRebuild?: () => void;
}

const DEFAULT_TTL_SECONDS = 1800;

export function PreviewAuditFooter({
  previewId,
  ttlSeconds = DEFAULT_TTL_SECONDS,
  fingerprint,
  sourceTurnIndex,
  revision,
  parentPreviewId,
  onRebuild,
}: Props) {
  const [remaining, setRemaining] = useState(ttlSeconds);

  useEffect(() => {
    setRemaining(ttlSeconds);
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const next = Math.max(0, ttlSeconds - elapsed);
      setRemaining(next);
      if (next === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [ttlSeconds, previewId]);

  const expired = remaining === 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const ttlLabel = expired ? "EXPIRED" : `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
  const shortId = previewId.length > 16 ? `${previewId.slice(0, 16)}…` : previewId;
  const shortFp = fingerprint ? (fingerprint.length > 8 ? `${fingerprint.slice(0, 8)}…` : fingerprint) : null;
  const shortParent = parentPreviewId && parentPreviewId.length > 16
    ? `${parentPreviewId.slice(0, 16)}…`
    : parentPreviewId;

  return (
    <footer className="mt-3 flex flex-wrap items-center gap-2 border-t pt-2 text-[10px] text-muted-foreground">
      <span className="font-mono" title={previewId}>{shortId}</span>
      <span>·</span>
      <span className={expired ? "text-destructive font-semibold" : ""}>TTL {ttlLabel}</span>
      {shortFp ? (
        <>
          <span>·</span>
          <span className="font-mono" title={fingerprint}>fp {shortFp}</span>
        </>
      ) : null}
      {typeof revision === "number" ? (
        <>
          <span>·</span>
          <span>rev {revision}</span>
        </>
      ) : null}
      {shortParent ? (
        <>
          <span>·</span>
          <span className="font-mono" title={parentPreviewId ?? undefined}>parent {shortParent}</span>
        </>
      ) : null}
      {sourceTurnIndex !== undefined ? (
        <>
          <span>·</span>
          <span>src msg #{sourceTurnIndex}</span>
        </>
      ) : null}
      {expired && onRebuild ? (
        <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-[10px]" onClick={onRebuild}>
          <RefreshCwIcon className="mr-1 h-3 w-3" />
          Rebuild
        </Button>
      ) : null}
    </footer>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator && npm run test -- --run src/features/global-chat/preview/shared/PreviewAuditFooter.test.tsx 2>&1 | tail -10`

Expected: all 3 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
git add src/features/global-chat/preview/shared/PreviewAuditFooter.tsx src/features/global-chat/preview/shared/PreviewAuditFooter.test.tsx
git commit -m "feat(preview): PreviewAuditFooter collapses to single-line row with truncation"
```

### Task 17: Final full regression + GitNexus refresh

**Files:** (no files modified)

- [ ] **Step 1: Full typecheck + vitest suite**

Run:

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
npx tsc --noEmit 2>&1 | tail -5
npm run test -- --run 2>&1 | tail -15
```

Expected: typecheck clean; every test suite passes (existing 148 + new buildComposerTurn + new EditableFieldsGroups + new PreviewRiskHeatmap + new PreviewAuditFooter tests).

- [ ] **Step 2: Refresh GitNexus index**

Run: `gitnexus analyze 2>&1 | tail -5`

Expected: `Repository indexed successfully` line.

- [ ] **Step 3: Manual smoke checklist (browser, flag on)**

The engineer runs this list; tick each item as they go:

- [ ] Composer form shows App + Page selects between Market and Optimization goal. Both required; Build preview stays disabled until both chosen.
- [ ] Composer submit → preview lands with v2 frame; no 422.
- [ ] Chat pane auto-switches away from Welcome state; synthetic user bubble's first line reads `Composer · CREATE · <game> · <country> · $<budget>/day`; assistant bubble includes the artifact id.
- [ ] Sidebar session title reads the first line of the synthetic user bubble only (no newlines bleeding in).
- [ ] Preview renders editable fields grouped (Campaign expanded by default; Adsets + Ads collapsed with chevrons). auto_generated fields hidden under a muted reveal footer.
- [ ] RiskHeatmap shows compact 1-line strip when artifact is green or only blocks `manual_confirm_required`; full card when RED reason or warnings appear.
- [ ] AuditFooter fits one row with truncated previewId/fp and rev indicator; hover shows full via tooltip.
- [ ] EDIT preview variant still renders diff for changed fields (test with existing agent-chat edit flow).

---

## Self-Review

### Spec coverage

- **Feature 1 — Synthetic chat turn:** Task 8 (helper + tests), Task 9 (appendMessages hook), Task 10 (title backfill), Task 11 (ChatShell invoke) ✓.
- **Feature 2 — Compact preview:** Task 12 (EditableFieldsGroups), Task 13 (Create swap), Task 14 (Edit swap with changedPaths), Task 15 (RiskHeatmap compact), Task 16 (AuditFooter compact) ✓. DUPLICATE stays untouched per spec ✓.
- **Feature 3 — App + Page pickers:** Task 1 (type ext), Task 2 (catalog exposes apps/pages), Task 3 (form UI), Task 4 (ChatPreviewPane pass-through), Task 5 (ChatShell wire + labels), Task 6 (deriveComposerIntent extension), Task 7 (form tests + bundle commit) ✓.

### Placeholder scan

No TBDs, no "handle edge cases", no "similar to Task N". Every code step has full code blocks. Commit messages all concrete. ✓

### Type consistency

- `ComposerSpec` extended once in Task 1 with `app_code` + `page_code`; every later reference (Tasks 3, 6, 7, 8, 11) uses exact field names. ✓
- `ComposerLabels` extended in Task 6 with `appName` + `pageName`; reused verbatim in Task 8 `buildComposerTurn`. ✓
- `EditableFieldsGroups` Props interface (Task 12) matches call sites in Task 13 (ChatPreviewCreate) + Task 14 (ChatPreviewEdit) — identical prop names `fields`, `fieldErrors`, `changedPaths`, `onEdit`, `onReset`, `onLockedClick`. ✓
- `appendMessages` signature declared in Task 9 (`(msgs: ChatMessage[]) => void`); consumed in Task 11 identically. ✓
- `useComposerCatalog` return shape adds `apps` + `pages` in Task 2; consumed in Task 5 via matching destructure. ✓
