# Smart Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Smart Dashboard" nav item to the global chat sidebar that opens `/smart-dashboard` — a page showing UA Overall KPIs + charts with FilterBar, embedded in the ChatGlobalShell.

**Architecture:** New route `/smart-dashboard` mirrors `/agents`: a `layout.tsx` wraps children in `ChatGlobalShell` (sidebar always visible), and `page.tsx` renders `SmartDashboardPage` from `src/features/smart-dashboard/`. `SmartDashboardPage` owns local filter + dateRange state and composes the existing `FilterBar` and `UAOverallSection` components without modifying them. A "Full Dashboard" link in the header navigates to `/dashboard/overview`.

**Tech Stack:** Next.js App Router, React, TypeScript, Vitest + React Testing Library, Tailwind CSS, lucide-react icons, shadcn/ui Button component.

---

## File Map

| Action | File |
|--------|------|
| Modify | `src/features/global-chat/shell/ChatSidebar.tsx` |
| Create | `src/features/smart-dashboard/SmartDashboardPage.tsx` |
| Create | `src/features/smart-dashboard/SmartDashboardPage.test.tsx` |
| Create | `src/app/(private)/smart-dashboard/layout.tsx` |
| Create | `src/app/(private)/smart-dashboard/page.tsx` |

---

### Task 1: Add "Smart Dashboard" nav item to ChatSidebar

**Files:**
- Modify: `src/features/global-chat/shell/ChatSidebar.tsx`

- [ ] **Step 1: Add `LayoutDashboardIcon` to the lucide-react import**

In `src/features/global-chat/shell/ChatSidebar.tsx`, find the lucide-react import block (line 6) and add `LayoutDashboardIcon`:

```tsx
import {
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  ChevronDownIcon,
  ClockIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SearchIcon,
  SquarePenIcon,
  Trash2Icon,
} from "lucide-react";
```

- [ ] **Step 2: Insert "Smart Dashboard" button above "New Chat"**

Find the `px-2 space-y-1` div in `ChatSidebar` (around line 94). The current order is:

```tsx
<div className="px-2 space-y-1">
  <div className="relative">
    {/* search input */}
  </div>
  <SidebarMenuButton onClick={onNew} className="justify-start gap-3 font-medium">
    <SquarePenIcon className="h-5 w-5" />
    <span>New Chat</span>
  </SidebarMenuButton>
  ...
```

Insert the "Smart Dashboard" item between the search input and "New Chat":

```tsx
<div className="px-2 space-y-1">
  <div className="relative">
    <SearchIcon className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
    <SidebarInput
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      placeholder="Search chats"
      className="h-9 pl-8 text-sm"
    />
  </div>
  <SidebarMenuButton asChild tooltip="Smart Dashboard" className="justify-start gap-3 font-medium">
    <Link href="/smart-dashboard">
      <LayoutDashboardIcon className="h-5 w-5" />
      <span>Smart Dashboard</span>
    </Link>
  </SidebarMenuButton>
  <SidebarMenuButton onClick={onNew} className="justify-start gap-3 font-medium">
    <SquarePenIcon className="h-5 w-5" />
    <span>New Chat</span>
  </SidebarMenuButton>
  ...
```

- [ ] **Step 3: Run the dev server and visually verify**

```bash
npm run dev
```

Open the app, check the sidebar. "Smart Dashboard" should appear above "New Chat" with a dashboard grid icon. Clicking it should navigate to `/smart-dashboard` (404 is expected until Task 3).

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/shell/ChatSidebar.tsx
git commit -m "feat(sidebar): add Smart Dashboard nav item above New Chat"
```

---

### Task 2: Create SmartDashboardPage component

**Files:**
- Create: `src/features/smart-dashboard/SmartDashboardPage.tsx`
- Create: `src/features/smart-dashboard/SmartDashboardPage.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/features/smart-dashboard/SmartDashboardPage.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SmartDashboardPage } from "./SmartDashboardPage";

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: null, userInfo: null, games: [], countries: [] } }),
}));

vi.mock("@/lib/hooks/use-api-dashboard", () => ({
  useDashboardApi: () => ({ getUaOverallApi: vi.fn().mockResolvedValue({ kpiMetrics: [], chartData: [] }) }),
  buildUaDashboardRequest: vi.fn(() => ({})),
}));

vi.mock("@/components/layout/pages/dashboard/FilterBar", () => ({
  default: () => <div data-testid="filter-bar" />,
}));

vi.mock("@/components/layout/pages/dashboard/UAOverallSection", () => ({
  default: () => <div data-testid="ua-overall-section" />,
}));

describe("SmartDashboardPage", () => {
  it("renders the Smart Dashboard heading", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByRole("heading", { name: /smart dashboard/i })).toBeInTheDocument();
  });

  it("renders a link to the full dashboard", () => {
    render(<SmartDashboardPage />);
    const link = screen.getByRole("link", { name: /full dashboard/i });
    expect(link).toHaveAttribute("href", "/dashboard/overview");
  });

  it("renders FilterBar and UAOverallSection", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
    expect(screen.getByTestId("ua-overall-section")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/features/smart-dashboard/SmartDashboardPage.test.tsx
```

Expected: FAIL — `Cannot find module './SmartDashboardPage'`

- [ ] **Step 3: Create SmartDashboardPage component**

Create `src/features/smart-dashboard/SmartDashboardPage.tsx`:

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { addDays } from "date-fns";
import { ArrowUpRightIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import FilterBar from "@/components/layout/pages/dashboard/FilterBar";
import UAOverallSection from "@/components/layout/pages/dashboard/UAOverallSection";

type Filters = {
  game: string;
  geo: string;
  platform: string;
  channel: string;
};

function getDefaultDateRange(): DateRange {
  return { from: addDays(new Date(), -14), to: new Date() };
}

export function SmartDashboardPage() {
  const [filters, setFilters] = useState<Filters>({
    game: "",
    geo: "",
    platform: "",
    channel: "",
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>(getDefaultDateRange);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleRefresh = () => {
    setDateRange({ ...dateRange });
  };

  return (
    <div className="p-6 overflow-auto h-full">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold">Smart Dashboard</h1>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/overview">
            <ArrowUpRightIcon className="h-4 w-4 mr-1.5" />
            Full Dashboard
          </Link>
        </Button>
      </div>
      <FilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onRefresh={handleRefresh}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
      />
      <UAOverallSection filters={filters} dateRange={dateRange} />
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/features/smart-dashboard/SmartDashboardPage.test.tsx
```

Expected: all 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/smart-dashboard/SmartDashboardPage.tsx src/features/smart-dashboard/SmartDashboardPage.test.tsx
git commit -m "feat(smart-dashboard): add SmartDashboardPage with FilterBar + UAOverallSection"
```

---

### Task 3: Create the Next.js route files

**Files:**
- Create: `src/app/(private)/smart-dashboard/layout.tsx`
- Create: `src/app/(private)/smart-dashboard/page.tsx`

- [ ] **Step 1: Create layout.tsx**

Create `src/app/(private)/smart-dashboard/layout.tsx` — mirrors `src/app/(private)/agents/layout.tsx` exactly:

```tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ChatGlobalShell } from "@/features/global-chat/shell/ChatGlobalShell";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

export default function SmartDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiAuthentication();

  useEffect(() => {
    const userInfo = keys?.userInfo;
    if (!userInfo) {
      router.push("/login");
    }
  }, [router, keys]);

  useEffectOnce({
    callback: () => {
      const fetchInfo = async () => {
        const userInfo = await getUserInfo();
        if (!userInfo) {
          router.push("/login");
        }
      };
      fetchInfo();
    },
  });

  return <ChatGlobalShell>{children}</ChatGlobalShell>;
}
```

- [ ] **Step 2: Create page.tsx**

Create `src/app/(private)/smart-dashboard/page.tsx`:

```tsx
import { SmartDashboardPage } from "@/features/smart-dashboard/SmartDashboardPage";

export default function Page() {
  return <SmartDashboardPage />;
}
```

- [ ] **Step 3: Run the full test suite**

```bash
npx vitest run
```

Expected: all tests pass (no regressions).

- [ ] **Step 4: Verify in browser**

```bash
npm run dev
```

1. Open the app — sidebar shows "Smart Dashboard" above "New Chat".
2. Click "Smart Dashboard" — navigates to `/smart-dashboard`, page loads with FilterBar + UA Overall charts.
3. Click "Full Dashboard" button — navigates to `/dashboard/overview`.
4. Unauthenticated visit to `/smart-dashboard` — should redirect to `/login`.

- [ ] **Step 5: Commit**

```bash
git add src/app/(private)/smart-dashboard/layout.tsx src/app/(private)/smart-dashboard/page.tsx
git commit -m "feat(smart-dashboard): add /smart-dashboard route with ChatGlobalShell"
```
