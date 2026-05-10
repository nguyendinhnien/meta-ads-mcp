# Global Chat — Legacy UI Deeplinks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm ExternalLink icons vào CampaignListRow dropdown (preview pane) và document URL patterns để agent embed markdown links vào chat bubble — cả hai mở legacy UI trong tab mới.

**Architecture:** URL builder util tập trung tại `legacy-urls.ts` (pure functions, testable). `CampaignListRow` nhận thêm `workspaceCode?`/`adAccountId?` props và render ExternalLink icons cạnh Edit/Duplicate trong dropdown. `ChatPreviewList` truyền data từ `bundle.list_filters_applied` xuống mỗi row. Chat bubble không cần FE change (`chat-markdown.tsx` đã có `target="_blank"`).

**Tech Stack:** TypeScript, React, Vitest, @testing-library/react, jsdom

---

## File Map

| Action | Path |
|---|---|
| Create | `src/features/global-chat/preview/list/legacy-urls.ts` |
| Create | `src/features/global-chat/preview/list/legacy-urls.test.ts` |
| Modify | `src/features/global-chat/preview/list/CampaignListRow.tsx` |
| Create | `src/features/global-chat/preview/list/CampaignListRow.test.tsx` |
| Modify | `src/features/global-chat/preview/ChatPreviewList.tsx` |

---

## Task 1: URL Builder Utility

**Files:**
- Create: `src/features/global-chat/preview/list/legacy-urls.ts`
- Create: `src/features/global-chat/preview/list/legacy-urls.test.ts`

### Step 1.1 — Write failing tests

Create `src/features/global-chat/preview/list/legacy-urls.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { buildLegacyUrl } from "./legacy-urls";

describe("buildLegacyUrl", () => {
  const base = { workspaceCode: "WS1", adAccountId: "ACT_123" };

  it("builds list URL", () => {
    const url = buildLegacyUrl("list", base);
    expect(url).toBe("/fb/campaigns?workspaceCode=WS1&adAccountId=ACT_123&view=list");
  });

  it("builds edit URL with campaignCode and action=edit", () => {
    const url = buildLegacyUrl("edit", { ...base, campaignCode: "cmp_001" });
    expect(url).toContain("/fb/campaign-manage");
    expect(url).toContain("campaignCode=cmp_001");
    expect(url).toContain("action=edit");
  });

  it("builds duplicate URL with action=copy", () => {
    const url = buildLegacyUrl("duplicate", { ...base, campaignCode: "cmp_002" });
    expect(url).toContain("/fb/campaign-manage");
    expect(url).toContain("campaignCode=cmp_002");
    expect(url).toContain("action=copy");
  });

  it("builds campaign-creator URL", () => {
    const url = buildLegacyUrl("campaign-creator", base);
    expect(url).toBe("/fb/campaign-creator?workspaceCode=WS1&adAccountId=ACT_123");
  });

  it("builds adset-creator URL with campaign_ids when provided", () => {
    const url = buildLegacyUrl("adset-creator", { ...base, campaignCode: "cmp_003" });
    expect(url).toContain("/fb/adset-creator");
    expect(url).toContain("campaign_ids=cmp_003");
  });

  it("builds adset-creator URL without campaign_ids when campaignCode missing", () => {
    const url = buildLegacyUrl("adset-creator", base);
    expect(url).toContain("/fb/adset-creator");
    expect(url).not.toContain("campaign_ids");
  });

  it("builds ad-creator URL", () => {
    const url = buildLegacyUrl("ad-creator", base);
    expect(url).toBe("/fb/ad-creator?workspaceCode=WS1&adAccountId=ACT_123");
  });
});
```

- [ ] **Step 1.2 — Run tests to verify they fail**

```bash
cd /Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator
pnpm test -- legacy-urls
```

Expected: FAIL — `Cannot find module './legacy-urls'`

- [ ] **Step 1.3 — Implement `legacy-urls.ts`**

Create `src/features/global-chat/preview/list/legacy-urls.ts`:

```ts
export type LegacyUrlAction =
  | "list"
  | "edit"
  | "duplicate"
  | "campaign-creator"
  | "adset-creator"
  | "ad-creator";

export type LegacyUrlParams = {
  workspaceCode: string;
  adAccountId: string;
  campaignCode?: string;
};

export function buildLegacyUrl(action: LegacyUrlAction, params: LegacyUrlParams): string {
  const { workspaceCode, adAccountId, campaignCode } = params;
  const q = new URLSearchParams({ workspaceCode, adAccountId });

  switch (action) {
    case "list":
      q.set("view", "list");
      return `/fb/campaigns?${q}`;
    case "edit":
      if (campaignCode) q.set("campaignCode", campaignCode);
      q.set("action", "edit");
      return `/fb/campaign-manage?${q}`;
    case "duplicate":
      if (campaignCode) q.set("campaignCode", campaignCode);
      q.set("action", "copy");
      return `/fb/campaign-manage?${q}`;
    case "campaign-creator":
      return `/fb/campaign-creator?${q}`;
    case "adset-creator":
      if (campaignCode) q.set("campaign_ids", campaignCode);
      return `/fb/adset-creator?${q}`;
    case "ad-creator":
      return `/fb/ad-creator?${q}`;
  }
}
```

- [ ] **Step 1.4 — Run tests to verify they pass**

```bash
pnpm test -- legacy-urls
```

Expected: PASS — 7 tests

- [ ] **Step 1.5 — Commit**

```bash
git add src/features/global-chat/preview/list/legacy-urls.ts \
        src/features/global-chat/preview/list/legacy-urls.test.ts
git commit -m "feat(global-chat): legacy URL builder util for 6 deeplink actions"
```

---

## Task 2: CampaignListRow — ExternalLink Icons

**Files:**
- Modify: `src/features/global-chat/preview/list/CampaignListRow.tsx`
- Create: `src/features/global-chat/preview/list/CampaignListRow.test.tsx`

- [ ] **Step 2.1 — Write failing tests**

Create `src/features/global-chat/preview/list/CampaignListRow.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CampaignListRow } from "./CampaignListRow";

const baseRow = {
  id: "cmp_001",
  name: "Zombie Defense VN",
  status: "ACTIVE" as const,
};

function openDropdown() {
  fireEvent.click(screen.getByRole("button", { name: /more actions/i }));
}

describe("CampaignListRow — deeplinks", () => {
  it("renders ExternalLink for edit when workspaceCode + adAccountId provided", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    openDropdown();
    const link = screen.getByRole("link", { name: /open edit in legacy ui/i });
    expect(link).toHaveAttribute("href", expect.stringContaining("action=edit"));
    expect(link).toHaveAttribute("href", expect.stringContaining("campaignCode=cmp_001"));
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders ExternalLink for duplicate with action=copy", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    openDropdown();
    const link = screen.getByRole("link", { name: /open duplicate in legacy ui/i });
    expect(link).toHaveAttribute("href", expect.stringContaining("action=copy"));
  });

  it("hides ExternalLinks when workspaceCode is missing", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        adAccountId="ACT_123"
      />,
    );
    openDropdown();
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /open duplicate in legacy ui/i })).not.toBeInTheDocument();
  });

  it("hides ExternalLinks when adAccountId is missing", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
      />,
    );
    openDropdown();
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
  });

  it("clicking ExternalLink does not trigger onAction", () => {
    const onAction = vi.fn();
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={onAction}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    openDropdown();
    const link = screen.getByRole("link", { name: /open edit in legacy ui/i });
    fireEvent.click(link);
    expect(onAction).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2.2 — Run tests to verify they fail**

```bash
pnpm test -- CampaignListRow
```

Expected: FAIL — `workspaceCode` / `adAccountId` props không tồn tại, ExternalLink không render

- [ ] **Step 2.3 — Implement: update `CampaignListRow.tsx`**

Replace the file with the updated version. Key changes: thêm props, import `buildLegacyUrl`, thêm ExternalLink `<a>` bên trong DropdownMenuItem của Edit và Duplicate.

Full content of `src/features/global-chat/preview/list/CampaignListRow.tsx`:

```tsx
"use client";

import {
  CopyIcon,
  ExternalLinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PauseIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { CampaignListRow as Row } from "../../global-chat-contract";
import type { CampaignListRowAction } from "./campaign-list-actions";
import { buildLegacyUrl } from "./legacy-urls";
import { objectiveLabel } from "./objective-labels";
import { formatRelativeTime } from "./format-relative-time";

interface Props {
  row: Row;
  isSelected: boolean;
  onSelect: () => void;
  onAction: (action: CampaignListRowAction) => void;
  workspaceCode?: string;
  adAccountId?: string;
}

const STATUS_DOT: Record<Row["status"], string> = {
  ACTIVE: "bg-emerald-500",
  PAUSED: "bg-amber-500",
  ARCHIVED: "bg-zinc-400",
};

function currencySymbol(currency?: string) {
  if (currency === "USD" || !currency) return "$";
  if (currency === "VND") return "₫";
  return `${currency} `;
}

function formatBudget(b: NonNullable<Row["daily_budget"]>) {
  const text = b.amount % 1 === 0 ? b.amount.toFixed(0) : b.amount.toFixed(2);
  return `${currencySymbol(b.currency)}${text}/d`;
}

function formatCpi(insights: NonNullable<Row["insights"]>) {
  if (insights.cpi === undefined) return null;
  return `${currencySymbol(insights.currency)}${insights.cpi.toFixed(2)} CPI`;
}

export function CampaignListRow({ row, isSelected, onSelect, onAction, workspaceCode, adAccountId }: Props) {
  const installs = row.insights?.installs;
  const cpi = row.insights?.cpi;
  const hasMeaningfulInsights =
    (typeof installs === "number" && installs > 0) ||
    (typeof cpi === "number" && cpi > 0);
  const cpiLabel = hasMeaningfulInsights && row.insights ? formatCpi(row.insights) : null;
  const objective = objectiveLabel(row.objective);
  const updatedAtRel = formatRelativeTime(row.updated_at);

  const legacyUrls =
    workspaceCode && adAccountId
      ? {
          edit: buildLegacyUrl("edit", { workspaceCode, adAccountId, campaignCode: row.id }),
          duplicate: buildLegacyUrl("duplicate", { workspaceCode, adAccountId, campaignCode: row.id }),
        }
      : null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      title={row.id}
      className={cn(
        "group flex cursor-pointer gap-3 rounded-md border p-3 transition-colors hover:bg-accent/40",
        isSelected && "bg-accent/70 ring-2 ring-primary/60",
      )}
    >
      <span
        className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", STATUS_DOT[row.status])}
        title={row.status}
      />
      <div className="min-w-0 flex-1">
        <div className="line-clamp-3 break-words text-sm font-medium leading-snug">
          {row.name}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {objective ? <span>{objective}</span> : null}
          {row.daily_budget ? (
            <span className="inline-flex items-center gap-1">
              <span>{formatBudget(row.daily_budget)}</span>
              {row.daily_budget.source === "adset_sum" ? (
                <span
                  className="rounded-sm border border-muted-foreground/30 bg-muted/40 px-1 text-[9px] font-medium uppercase tracking-wide"
                  title="Budget summed from adsets (ABO — campaign-level budget not set)"
                >
                  ABO
                </span>
              ) : null}
            </span>
          ) : null}
          {hasMeaningfulInsights && typeof installs === "number" ? (
            <span>{installs} inst</span>
          ) : null}
          {cpiLabel ? <span>{cpiLabel}</span> : null}
          {updatedAtRel ? <span>{updatedAtRel}</span> : null}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => e.stopPropagation()}
            className="h-7 w-7 shrink-0 p-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
            aria-label="More actions"
          >
            <MoreHorizontalIcon className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuItem onClick={() => onAction("edit")}>
            <PencilIcon className="mr-2 h-3.5 w-3.5" />
            Edit
            {legacyUrls && (
              <a
                href={legacyUrls.edit}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open edit in legacy UI"
                onClick={(e) => e.stopPropagation()}
                className="ml-auto pl-2 text-muted-foreground hover:text-primary"
              >
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction("duplicate")}>
            <CopyIcon className="mr-2 h-3.5 w-3.5" />
            Duplicate
            {legacyUrls && (
              <a
                href={legacyUrls.duplicate}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open duplicate in legacy UI"
                onClick={(e) => e.stopPropagation()}
                className="ml-auto pl-2 text-muted-foreground hover:text-primary"
              >
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onAction("pause")}
            disabled={row.status === "PAUSED" || row.status === "ARCHIVED"}
          >
            <PauseIcon className="mr-2 h-3.5 w-3.5" />
            Pause
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onAction("view_fb")}>
            <ExternalLinkIcon className="mr-2 h-3.5 w-3.5" />
            View on Facebook
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
```

- [ ] **Step 2.4 — Run tests to verify they pass**

```bash
pnpm test -- CampaignListRow
```

Expected: PASS — 5 tests

- [ ] **Step 2.5 — Commit**

```bash
git add src/features/global-chat/preview/list/CampaignListRow.tsx \
        src/features/global-chat/preview/list/CampaignListRow.test.tsx
git commit -m "feat(global-chat): ExternalLink icons in campaign list row dropdown"
```

---

## Task 3: ChatPreviewList — Pass workspace/adAccount to rows

**Files:**
- Modify: `src/features/global-chat/preview/ChatPreviewList.tsx`

- [ ] **Step 3.1 — Write failing test**

Create `src/features/global-chat/preview/ChatPreviewList.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChatPreviewList } from "./ChatPreviewList";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

const makeBundle = (overrides?: Partial<CampaignManagePreviewPayload>): CampaignManagePreviewPayload => ({
  type: "campaign_manage",
  previewId: "prev_1",
  list_rows: [
    { id: "cmp_001", name: "Test Campaign", status: "ACTIVE" },
  ],
  list_total_count: 1,
  list_truncated: false,
  list_has_more: false,
  list_filters_applied: {
    workspace_code: "WS1",
    ad_account_id: "ACT_123",
  },
  ...overrides,
});

describe("ChatPreviewList — deeplink prop passthrough", () => {
  it("passes workspace_code and ad_account_id from bundle to CampaignListRow", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle()}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );
    // Open the row's dropdown
    fireEvent.click(screen.getByRole("button", { name: /more actions/i }));
    // ExternalLink icon should appear because workspace + adAccount were passed
    expect(screen.getByRole("link", { name: /open edit in legacy ui/i })).toBeInTheDocument();
  });

  it("omits ExternalLinks when list_filters_applied is missing workspace_code", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({ list_filters_applied: { ad_account_id: "ACT_123" } })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /more actions/i }));
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 3.2 — Run test to verify it fails**

```bash
pnpm test -- ChatPreviewList
```

Expected: FAIL — ExternalLink không render vì props chưa được truyền xuống

- [ ] **Step 3.3 — Update `ChatPreviewList.tsx`: truyền props xuống CampaignListRow**

Trong `src/features/global-chat/preview/ChatPreviewList.tsx`, tìm đoạn render `CampaignListRow` (line 79-85) và update:

```tsx
{rows.map((row) => (
  <CampaignListRow
    key={row.id}
    row={row}
    isSelected={selectedIds.has(row.id)}
    onSelect={() => onToggleSelect(row.id)}
    onAction={(action) => onRowAction(row.id, action)}
    workspaceCode={bundle.list_filters_applied?.workspace_code}
    adAccountId={bundle.list_filters_applied?.ad_account_id}
  />
))}
```

- [ ] **Step 3.4 — Run all tests to verify everything passes**

```bash
pnpm test -- legacy-urls CampaignListRow ChatPreviewList
```

Expected: PASS — tất cả tests

- [ ] **Step 3.5 — Run full test suite để check không có regression**

```bash
pnpm test
```

Expected: PASS — không có test mới bị break

- [ ] **Step 3.6 — Commit**

```bash
git add src/features/global-chat/preview/ChatPreviewList.tsx \
        src/features/global-chat/preview/ChatPreviewList.test.tsx
git commit -m "feat(global-chat): wire workspace/adAccount to CampaignListRow deeplinks"
```

---

## Out of Scope (không implement trong plan này)

- Agent system prompt update — admin task qua `/admin/settings/prompts`
- `chat-markdown.tsx` — không cần sửa (đã có `target="_blank"`)

## Verify Assumption Before Starting

> **⚠️ Verify với BE:** `CampaignListRow.id` (giá trị BE trả về trong `list_preview` SSE) có phải là cùng giá trị mà `/fb/campaign-manage?campaignCode=` expect không? Nếu sai → BE cần thêm `campaign_code` field vào `CampaignListRow` type trước khi FE implement Task 2-3.
