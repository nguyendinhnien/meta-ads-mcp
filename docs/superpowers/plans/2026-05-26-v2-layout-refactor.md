# V2 Layout Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/v2` feel like one coherent workspace app while preserving the chat-first workflow, global scope, and existing page behavior.

**Architecture:** Move repeated auth protection into the `/v2` parent shell, keep chat as a specialized route, and make non-chat pages share a common page frame. Split navigation responsibilities so app navigation, chat session navigation, and page-level controls each have a clear visual role.

**Tech Stack:** Next.js App Router, React client components, Tailwind, shadcn sidebar/tabs/buttons, Vitest/Testing Library, GitNexus impact checks.

---

## Current Surface Map

- `/v2/layout.tsx` currently only wraps `V2ScopeProvider`.
- `/v2/chat/page.tsx` renders `ChatShell`, which owns `SidebarProvider`, `ChatSidebar`, thread, and preview pane.
- `/v2/agents/layout.tsx`, `/v2/schedules/layout.tsx`, and `/v2/smart-dashboard/layout.tsx` each repeat auth checks and wrap children in `ChatGlobalShell`.
- `ChatGlobalShell` gives non-chat pages the same sidebar/session list as chat.
- `SmartDashboardPage`, `AgentManagementPage`, and `SchedulesPage` each define their own header/body spacing.

## Target File Structure

- Create `src/features/global-chat/shell/V2AuthGate.tsx`
  - Client-side auth guard for every `/v2/*` route.
  - Owns `useKeys`, `useApiAuthentication`, `useEffectOnce`, and redirect-to-login behavior.

- Create `src/features/global-chat/shell/V2PageFrame.tsx`
  - Shared non-chat page frame: header, title, optional icon, description, meta, actions, toolbar, and scroll body.
  - Used by Agents, Schedules, and Smart Dashboard.

- Modify `src/app/(private)/v2/layout.tsx`
  - Wrap children with `V2ScopeProvider` and `V2AuthGate`.

- Modify `src/app/(private)/v2/agents/layout.tsx`
  - Remove duplicated auth guard.
  - Keep `ChatGlobalShell`.

- Modify `src/app/(private)/v2/schedules/layout.tsx`
  - Remove duplicated auth guard.
  - Keep `ChatGlobalShell`.

- Modify `src/app/(private)/v2/smart-dashboard/layout.tsx`
  - Remove duplicated auth guard.
  - Keep `ChatGlobalShell`.

- Modify `src/features/global-chat/shell/ChatSidebar.tsx`
  - Make app nav distinct from chat sessions.
  - Add explicit `Chat` nav item.
  - Keep `Smart Dashboard`, `Agents`, `Schedules`, `Knowledge Bases`, and `Skill Management`.
  - Move session search and session groups under a `Chats` section so non-chat pages do not feel dominated by chat history.

- Modify `src/features/global-chat/shell/AgentManagementPage.tsx`
  - Use `V2PageFrame`.
  - Move search/create controls into frame toolbar/actions.

- Modify `src/features/global-chat/shell/SchedulesPage.tsx`
  - Use `V2PageFrame`.
  - Move filter/create/reload controls into frame toolbar/actions.

- Modify `src/features/smart-dashboard/SmartDashboardPage.tsx`
  - Use `V2PageFrame`.
  - Move `SmartFilterBar` into frame toolbar.
  - Keep the current analysis flow tabs.

---

### Task 1: Centralize `/v2` Auth Protection

**Files:**
- Create: `src/features/global-chat/shell/V2AuthGate.tsx`
- Modify: `src/app/(private)/v2/layout.tsx`
- Modify: `src/app/(private)/v2/agents/layout.tsx`
- Modify: `src/app/(private)/v2/schedules/layout.tsx`
- Modify: `src/app/(private)/v2/smart-dashboard/layout.tsx`
- Test: `src/features/global-chat/shell/V2AuthGate.test.tsx`

- [ ] **Step 1: Run impact checks before editing symbols**

Run:

```bash
npx gitnexus impact "Function:src/app/(private)/v2/layout.tsx:V2Layout" --repo p25002_the_creator --direction upstream --include-tests
npx gitnexus impact "Function:src/app/(private)/v2/agents/layout.tsx:AgentsLayout" --repo p25002_the_creator --direction upstream --include-tests
npx gitnexus impact "Function:src/app/(private)/v2/schedules/layout.tsx:SchedulesLayout" --repo p25002_the_creator --direction upstream --include-tests
npx gitnexus impact "Function:src/app/(private)/v2/smart-dashboard/layout.tsx:SmartDashboardLayout" --repo p25002_the_creator --direction upstream --include-tests
```

Expected: LOW or acceptable MEDIUM. If HIGH/CRITICAL, stop and report blast radius.

- [ ] **Step 2: Write `V2AuthGate` test**

Create `src/features/global-chat/shell/V2AuthGate.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { V2AuthGate } from "./V2AuthGate";

const pushMock = vi.fn();
let keysMock: any;
let getUserInfoMock: ReturnType<typeof vi.fn>;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: keysMock }),
}));

vi.mock("@/lib/hooks/use-api-authentication", () => ({
  useApiAuthentication: () => ({ getUserInfo: getUserInfoMock }),
}));

vi.mock("@/lib/hooks/use-general", () => ({
  useEffectOnce: ({ callback }: { callback: () => void }) => callback(),
}));

describe("V2AuthGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    keysMock = { userInfo: { email: "operator@example.com" } };
    getUserInfoMock = vi.fn().mockResolvedValue({ email: "operator@example.com" });
  });

  it("renders children when user is authenticated", async () => {
    render(
      <V2AuthGate>
        <div>Protected content</div>
      </V2AuthGate>,
    );

    expect(screen.getByText("Protected content")).toBeInTheDocument();
    await waitFor(() => expect(getUserInfoMock).toHaveBeenCalled());
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("redirects to login when local keys have no user", async () => {
    keysMock = { userInfo: null };
    getUserInfoMock.mockResolvedValue(null);

    render(
      <V2AuthGate>
        <div>Protected content</div>
      </V2AuthGate>,
    );

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
  });

  it("redirects to login when getUserInfo returns null", async () => {
    getUserInfoMock.mockResolvedValue(null);

    render(
      <V2AuthGate>
        <div>Protected content</div>
      </V2AuthGate>,
    );

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
  });
});
```

- [ ] **Step 3: Run test and confirm it fails**

Run:

```bash
npm test -- src/features/global-chat/shell/V2AuthGate.test.tsx
```

Expected: FAIL because `V2AuthGate` does not exist.

- [ ] **Step 4: Create `V2AuthGate`**

Create `src/features/global-chat/shell/V2AuthGate.tsx`:

```tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

interface V2AuthGateProps {
  children: React.ReactNode;
}

export function V2AuthGate({ children }: V2AuthGateProps) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiAuthentication();

  useEffect(() => {
    if (!keys?.userInfo) {
      router.push("/login");
    }
  }, [keys?.userInfo, router]);

  useEffectOnce({
    callback: () => {
      const fetchInfo = async () => {
        const userInfo = await getUserInfo();
        if (!userInfo) {
          router.push("/login");
        }
      };
      void fetchInfo();
    },
  });

  return <>{children}</>;
}
```

- [ ] **Step 5: Wrap parent `/v2` layout**

Modify `src/app/(private)/v2/layout.tsx`:

```tsx
import { V2ScopeProvider } from "@/features/v2-scope/use-v2-scope";
import { V2AuthGate } from "@/features/global-chat/shell/V2AuthGate";

export default function V2Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <V2ScopeProvider>
      <V2AuthGate>{children}</V2AuthGate>
    </V2ScopeProvider>
  );
}
```

- [ ] **Step 6: Remove duplicated auth from child layouts**

For `src/app/(private)/v2/agents/layout.tsx`, `src/app/(private)/v2/schedules/layout.tsx`, and `src/app/(private)/v2/smart-dashboard/layout.tsx`, replace each file with the same shape:

```tsx
"use client";

import { ChatGlobalShell } from "@/features/global-chat/shell/ChatGlobalShell";

export default function AgentsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <ChatGlobalShell>{children}</ChatGlobalShell>;
}
```

Use the correct exported function names per file:
- `AgentsLayout`
- `SchedulesLayout`
- `SmartDashboardLayout`

- [ ] **Step 7: Verify auth tests pass**

Run:

```bash
npm test -- src/features/global-chat/shell/V2AuthGate.test.tsx
```

Expected: PASS.

---

### Task 2: Create Shared Non-Chat Page Frame

**Files:**
- Create: `src/features/global-chat/shell/V2PageFrame.tsx`
- Test: `src/features/global-chat/shell/V2PageFrame.test.tsx`

- [ ] **Step 1: Write frame test**

Create `src/features/global-chat/shell/V2PageFrame.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { V2PageFrame } from "./V2PageFrame";

vi.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: () => <button type="button">Toggle Sidebar</button>,
}));

describe("V2PageFrame", () => {
  it("renders title, description, meta, actions, toolbar, and children", () => {
    render(
      <V2PageFrame
        title="Agents"
        description="Manage AI operators."
        meta={<span>local catalog</span>}
        actions={<button type="button">Create</button>}
        toolbar={<input aria-label="Search agents" />}
      >
        <div>Agent grid</div>
      </V2PageFrame>,
    );

    expect(screen.getByRole("heading", { name: "Agents" })).toBeInTheDocument();
    expect(screen.getByText("Manage AI operators.")).toBeInTheDocument();
    expect(screen.getByText("local catalog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeInTheDocument();
    expect(screen.getByLabelText("Search agents")).toBeInTheDocument();
    expect(screen.getByText("Agent grid")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test and confirm it fails**

Run:

```bash
npm test -- src/features/global-chat/shell/V2PageFrame.test.tsx
```

Expected: FAIL because `V2PageFrame` does not exist.

- [ ] **Step 3: Create `V2PageFrame`**

Create `src/features/global-chat/shell/V2PageFrame.tsx`:

```tsx
"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface V2PageFrameProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  contentClassName?: string;
}

export function V2PageFrame({
  title,
  description,
  icon,
  meta,
  actions,
  toolbar,
  children,
  contentClassName,
}: V2PageFrameProps) {
  return (
    <div className="flex h-svh min-h-0 flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-background/95 px-3 backdrop-blur-sm">
        <div className="flex min-h-12 items-center gap-3">
          <SidebarTrigger className="-ml-1" />
          {icon && <div className="shrink-0 text-muted-foreground">{icon}</div>}
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-sm font-medium">{title}</h1>
              {meta}
            </div>
            {description && (
              <p className="truncate text-xs text-muted-foreground">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
        {toolbar && <div className="border-t border-border/50 py-2">{toolbar}</div>}
      </header>
      <main className={cn("min-h-0 flex-1 overflow-auto px-6 py-5", contentClassName)}>
        {children}
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Verify frame tests pass**

Run:

```bash
npm test -- src/features/global-chat/shell/V2PageFrame.test.tsx
```

Expected: PASS.

---

### Task 3: Refactor Sidebar Information Architecture

**Files:**
- Modify: `src/features/global-chat/shell/ChatSidebar.tsx`
- Test: add or update `src/features/global-chat/shell/ChatSidebar.test.tsx`

- [ ] **Step 1: Run impact check**

Run:

```bash
npx gitnexus impact "Function:src/features/global-chat/shell/ChatSidebar.tsx:ChatSidebar" --repo p25002_the_creator --direction upstream --include-tests
```

Expected: LOW or acceptable MEDIUM. If HIGH/CRITICAL, stop and report blast radius.

- [ ] **Step 2: Write sidebar IA test**

Create or update `src/features/global-chat/shell/ChatSidebar.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChatSidebar } from "./ChatSidebar";

let pathnameMock = "/v2/smart-dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock,
}));

vi.mock("./ChatSidebarBranding", () => ({
  ChatSidebarBranding: () => <div>UA Companion</div>,
}));

vi.mock("@/components/nav-user", () => ({
  NavUser: () => <div>User</div>,
}));

vi.mock("@/features/dashboard/claude-files/components/claude-files-section", () => ({
  ClaudeFilesSection: () => <div>Files</div>,
}));

vi.mock("../lib/use-auto-session-flags", () => ({
  useAutoSessionFlags: () => ({
    autoSessionIds: new Set(),
    unreadAutoIds: new Set(),
    markRead: vi.fn(),
  }),
}));

describe("ChatSidebar", () => {
  beforeEach(() => {
    pathnameMock = "/v2/smart-dashboard";
  });

  it("separates workspace navigation from chat sessions", () => {
    render(
      <ChatSidebar
        sessions={[{ id: "s1", title: "Launch plan", updatedAt: 1, isPinned: false }]}
        activeId="s1"
        onSelect={vi.fn()}
        onNew={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
        onRename={vi.fn()}
      />,
    );

    expect(screen.getByText("Workspace")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /smart dashboard/i })).toHaveAttribute(
      "href",
      "/v2/smart-dashboard",
    );
    expect(screen.getByRole("link", { name: /^chat$/i })).toHaveAttribute("href", "/v2/chat");
    expect(screen.getByText("Chats")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search chats")).toBeInTheDocument();
    expect(screen.getByText("Launch plan")).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run test and confirm it fails**

Run:

```bash
npm test -- src/features/global-chat/shell/ChatSidebar.test.tsx
```

Expected: FAIL because current sidebar has no `Workspace` heading and no explicit `Chat` nav item.

- [ ] **Step 4: Refactor `ChatSidebar` header IA**

In `ChatSidebar.tsx`:
- Add `MessageSquareIcon` import from `lucide-react`.
- In `SidebarHeader`, keep `ChatSidebarBranding`.
- Add a `Workspace` label above app nav.
- Add app nav items in this order:
  - Smart Dashboard
  - Chat
  - Agents
  - Schedules
- Move `New Chat`, search input, pinned, and recents under a clear `Chats` area.

Implementation sketch for the top section:

```tsx
<SidebarHeader>
  <ChatSidebarBranding />
  <div className="px-2">
    <p className="mb-1 px-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70">
      Workspace
    </p>
    <SidebarMenu className="gap-0.5">
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          tooltip="Smart Dashboard"
          className={cn(
            "gap-3",
            pathname.startsWith("/v2/smart-dashboard") && "bg-primary/10 text-primary font-semibold",
          )}
          isActive={pathname.startsWith("/v2/smart-dashboard")}
        >
          <Link href="/v2/smart-dashboard">
            <LayoutDashboardIcon className="h-5 w-5" />
            <span>Smart Dashboard</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          tooltip="Chat"
          className={cn(
            "gap-3",
            pathname.startsWith("/v2/chat") && "bg-primary/10 text-primary font-semibold",
          )}
          isActive={pathname.startsWith("/v2/chat")}
        >
          <Link href="/v2/chat">
            <MessageSquareIcon className="h-5 w-5" />
            <span>Chat</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      ...
    </SidebarMenu>
  </div>
</SidebarHeader>
```

Use existing `SessionListItem` unchanged.

- [ ] **Step 5: Verify sidebar test passes**

Run:

```bash
npm test -- src/features/global-chat/shell/ChatSidebar.test.tsx
```

Expected: PASS.

---

### Task 4: Move Agents and Schedules onto `V2PageFrame`

**Files:**
- Modify: `src/features/global-chat/shell/AgentManagementPage.tsx`
- Modify: `src/features/global-chat/shell/SchedulesPage.tsx`
- Test: existing or new tests for each page if present

- [ ] **Step 1: Run impact checks**

Run:

```bash
npx gitnexus impact "Function:src/features/global-chat/shell/AgentManagementPage.tsx:AgentManagementPage" --repo p25002_the_creator --direction upstream --include-tests
npx gitnexus impact "Function:src/features/global-chat/shell/SchedulesPage.tsx:SchedulesPage" --repo p25002_the_creator --direction upstream --include-tests
```

Expected: LOW or acceptable MEDIUM. If HIGH/CRITICAL, stop and report blast radius.

- [ ] **Step 2: Refactor `AgentManagementPage`**

Replace the outer `div/header/main` with `V2PageFrame`.

Target shape:

```tsx
return (
  <V2PageFrame
    title="Agents"
    description="Browse, activate, schedule, and inspect UA operators."
    icon={<BotIcon className="size-4" />}
    meta={
      list.source === "static" && !list.loading ? (
        <span className="text-[11px] text-muted-foreground">local catalog</span>
      ) : null
    }
    actions={
      <Button
        size="sm"
        variant="outline"
        className="h-9 gap-1"
        disabled
        title="Create Agent coming soon"
      >
        <PlusIcon className="size-3.5" />
        <span>Create Agent · Coming soon</span>
      </Button>
    }
    toolbar={
      <div className="flex items-center gap-3">
        <div className="relative w-full max-w-sm">
          <SearchIcon className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search agents..."
            className="h-9 pl-7 text-sm"
          />
        </div>
        <Button size="sm" variant="ghost" className="h-9 gap-1 text-xs" onClick={list.reload}>
          <RefreshCwIcon className={cn("size-3.5", list.loading && "animate-spin")} />
          <span className="sr-only">Reload</span>
        </Button>
      </div>
    }
  >
    <div className="mx-auto w-full max-w-5xl space-y-4">
      {list.error && list.source === "static" && (...)}
      {filtered.length === 0 ? (...) : (...)}
    </div>
    ...modals...
  </V2PageFrame>
);
```

Remove `SidebarTrigger` import from this page after moving to the frame.

- [ ] **Step 3: Refactor `SchedulesPage`**

Target shape:

```tsx
return (
  <V2PageFrame
    title="Schedules"
    description="Create, run, and inspect recurring agent jobs."
    icon={<CalendarIcon className="size-4" />}
    meta={
      <span className={cn("rounded px-1.5 py-0.5 text-[11px]", ...)}>
        {limit.count}/{limit.limit} lịch
      </span>
    }
    actions={
      <Button
        size="sm"
        className="h-9 gap-1"
        onClick={() => setCreateOpen(true)}
        disabled={createDisabled}
        title={createTooltip}
      >
        <PlusIcon className="size-3.5" /> Create
      </Button>
    }
    toolbar={
      <div className="flex items-center gap-3">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as AgentId | "all")}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          {FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <Button size="sm" variant="ghost" className="h-9 gap-1 text-xs" onClick={list.reload}>
          <RefreshCwIcon className={cn("size-3.5", list.loading && "animate-spin")} />
          <span className="sr-only">Reload</span>
        </Button>
      </div>
    }
  >
    <div className="mx-auto w-full max-w-5xl space-y-4">
      ...existing alerts and schedule grid...
    </div>
    ...modals and drawer...
  </V2PageFrame>
);
```

Remove `SidebarTrigger` import from this page after moving to the frame.

- [ ] **Step 4: Run targeted tests**

Run:

```bash
npm test -- src/features/global-chat/shell
```

Expected: PASS. If there are no page tests for Agents/Schedules, rely on typecheck in Task 6 and add visual browser QA in Task 7.

---

### Task 5: Move Smart Dashboard onto `V2PageFrame`

**Files:**
- Modify: `src/features/smart-dashboard/SmartDashboardPage.tsx`
- Test: `src/features/smart-dashboard/SmartDashboardPage.test.tsx`

- [ ] **Step 1: Run impact check**

Run:

```bash
npx gitnexus impact "Function:src/features/smart-dashboard/SmartDashboardPage.tsx:SmartDashboardPage" --repo p25002_the_creator --direction upstream --include-tests
```

Expected: LOW or acceptable MEDIUM. If HIGH/CRITICAL, stop and report blast radius.

- [ ] **Step 2: Update test expectation for frame behavior**

In `SmartDashboardPage.test.tsx`, keep existing tab/flow assertions and add:

```tsx
expect(screen.getByRole("heading", { name: /smart dashboard/i })).toBeInTheDocument();
expect(screen.getByRole("link", { name: /full dashboard/i })).toHaveAttribute(
  "href",
  "/dashboard/overview",
);
expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
```

- [ ] **Step 3: Refactor page shell**

In `SmartDashboardPage.tsx`:
- Import `V2PageFrame` from `@/features/global-chat/shell/V2PageFrame`.
- Remove the local top header wrapper and sticky filter wrapper.
- Wrap content with:

```tsx
return (
  <V2PageFrame
    title="Smart Dashboard"
    description="Track portfolio health, break down performance, and move from diagnosis to action."
    actions={
      <Button variant="outline" size="sm" asChild>
        <Link href="/dashboard/overview">
          <ArrowUpRightIcon className="h-4 w-4 mr-1.5" />
          Full Dashboard
        </Link>
      </Button>
    }
    toolbar={
      <SmartFilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onRefresh={handleRefresh}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
      />
    }
  >
    <div ref={pageScrollContainerRef} className="min-h-0">
      <Tabs ...>
        ...existing tab content...
      </Tabs>
    </div>
  </V2PageFrame>
);
```

If `pageScrollContainerRef` is only used to scroll after cloning, keep the ref on the inner div and use `scrollIntoView` on the newest card later if needed. Do not keep a nested `overflow-auto h-full` inside `V2PageFrame` because the frame already owns page scroll.

- [ ] **Step 4: Run Smart Dashboard tests**

Run:

```bash
npm test -- src/features/smart-dashboard/SmartDashboardPage.test.tsx
```

Expected: PASS.

---

### Task 6: Typecheck and Full Focused Test Pass

**Files:**
- No planned file edits.

- [ ] **Step 1: Run focused route/shell tests**

Run:

```bash
npm test -- src/features/global-chat/shell src/features/smart-dashboard
```

Expected: PASS.

- [ ] **Step 2: Run typecheck**

Run:

```bash
npx tsc --noEmit --pretty false
```

Expected: exit code 0.

- [ ] **Step 3: Check whitespace/errors**

Run:

```bash
git diff --check
```

Expected: no output.

- [ ] **Step 4: Run GitNexus changed-scope check**

Run:

```bash
npx gitnexus detect-changes --repo p25002_the_creator
```

Expected: changed scope limited to `/v2` shell/layout/page-frame/sidebar and related tests. If unrelated runtime files appear, inspect before proceeding.

---

### Task 7: Browser Layout QA

**Files:**
- No planned file edits unless QA finds defects.

- [ ] **Step 1: Open local app**

Use Browser/IAB first. Navigate to:

```text
http://localhost:3000/v2/smart-dashboard/
```

Expected:
- If authenticated, Smart Dashboard renders inside the unified `/v2` shell.
- If redirected to `/login/`, record the blocker and still verify via tests/typecheck.

- [ ] **Step 2: Desktop visual checklist**

Check:
- Sidebar has clear `Workspace` app nav.
- `Chat` is a first-class nav item.
- Chat session search and recents are visually below app nav.
- Smart Dashboard header uses the same frame style as Agents/Schedules.
- Smart Dashboard filter toolbar is sticky only through the frame header, not as a second competing header.
- Tabs do not overflow at a 1366px wide viewport.

- [ ] **Step 3: Mobile visual checklist**

Use a mobile viewport around 390px wide.

Check:
- Sidebar trigger is visible.
- Header title/actions do not overlap.
- Smart Dashboard toolbar wraps without clipping.
- Flow tabs wrap or horizontally fit without text clipping.
- Chat preview pane remains collapsed by default on mobile.

- [ ] **Step 4: Route click checklist**

Click or navigate:

```text
/v2/chat
/v2/smart-dashboard
/v2/agents
/v2/schedules
```

Expected:
- Active sidebar item updates.
- No page has two unrelated top headers.
- Page scroll is contained in the content area.
- Chat still has resizable preview pane on desktop.

---

## Self-Review

- Spec coverage: Covers auth dedupe, shared layout shell, sidebar IA, non-chat page frame, Smart Dashboard frame, testing, typecheck, GitNexus, and browser QA.
- Placeholder scan: No `TBD`, no open-ended "handle edge cases", no unspecified test commands.
- Type consistency: Uses `V2AuthGate`, `V2PageFrame`, `DashboardTabValue`, `ChatGlobalShell`, and current route file names consistently.
- Intentional non-goals: This plan does not redesign agent cards, schedule cards, chat messages, composer forms, or Smart Dashboard table internals. Those can be separate visual passes after shell consistency is fixed.
