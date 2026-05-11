# Smart Dashboard — Design Spec

**Date:** 2026-05-11  
**Status:** Approved

## Overview

Add a "Smart Dashboard" nav item to the global chat sidebar that opens a dedicated `/smart-dashboard` route. The route renders the UA Overall section (KPI cards + Spending/CPD, ROAS, and Conversion charts) together with the existing FilterBar (game / geo / platform / channel + date range). The page lives inside `ChatGlobalShell` so the chat session sidebar is always visible.

## Architecture

### New files

| File | Purpose |
|------|---------|
| `src/app/(private)/smart-dashboard/layout.tsx` | Client component — `ChatGlobalShell` wrapper + auth redirect (mirrors `/agents/layout.tsx`) |
| `src/app/(private)/smart-dashboard/page.tsx` | Thin server component; renders `SmartDashboardPage` |
| `src/features/smart-dashboard/SmartDashboardPage.tsx` | Client component — owns filter + date-range state, composes FilterBar + UAOverallSection |

### Modified files

| File | Change |
|------|--------|
| `src/features/global-chat/shell/ChatSidebar.tsx` | Add "Smart Dashboard" `SidebarMenuButton` with `LayoutDashboardIcon`, placed above "New Chat" |

### Reused (no changes)

- `src/components/layout/pages/dashboard/UAOverallSection.tsx`
- `src/components/layout/pages/dashboard/FilterBar.tsx`
- `src/components/layout/pages/dashboard/KPICard.tsx`
- All chart utils (`format-utils`, `date-fill-utils`, `action-utils`)

## Navigation

In `ChatSidebar.tsx`, the header action area order becomes:

```
[ Search input          ]
[ Smart Dashboard       ]   ← new, LayoutDashboardIcon, Link href="/smart-dashboard"
[ New Chat              ]
[ Agents                ]
[ Schedules             ]
[ Data ▾                ]
  [ Knowledge Bases     ]
  [ Skill Management    ]
```

Uses `SidebarMenuButton asChild` + Next.js `Link` — same pattern as Agents and Schedules items.

## SmartDashboardPage

**State (local, no localStorage persistence):**
- `filters: { game: string; geo: string; platform: string; channel: string }` — defaults all empty
- `dateRange: DateRange | undefined` — defaults to last 14 days (matching dashboard default)

**Layout:**
```
<ChatGlobalShell>        ← provided by layout.tsx (same pattern as /agents)
  <div className="p-6 overflow-auto">
    <div className="flex items-center justify-between">
      <h1>Smart Dashboard</h1>
      <Link href="/dashboard/overview">   ← "Full Dashboard" button (ExternalLinkIcon or ArrowUpRightIcon)
    </div>
    <FilterBar filters={filters} dateRange={dateRange} onChange={...} />
    <UAOverallSection filters={filters} dateRange={dateRange} />
  </div>
</ChatGlobalShell>
```

The "Full Dashboard" button sits in the header row, right-aligned. Uses a ghost/outline button with an external-link icon, navigates to `/dashboard/overview`.

No tabs, no SectionNavigator, no creative/breakdown sections — UA Overall only.

## Route

`src/app/(private)/smart-dashboard/page.tsx` — a standard Next.js page inside the `(private)` route group (same auth boundary as `/agents`). No additional auth logic needed.

## Out of scope

- localStorage persistence of filter state (can be added later)
- Additional dashboard sections (Breakdown, Creative, Performance Details)
- Deep-linking to specific chart sections
