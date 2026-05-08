# Chat Context Breadcrumb Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay thế 2 dropdown lớn (`TeamSwitcher` + `AccountSelector`) ở `SidebarHeader` của `/chat` bằng 1 breadcrumb gọn `workspace / account` + env chip — click-to-expand bằng dropdown/popover hiện hữu, tiết kiệm ~60-70px vertical space.

**Architecture:** Tạo mới component `ChatContextBreadcrumb` đặt ở `src/features/global-chat/shell/`. Component tự fetch workspace list (giống `TeamSwitcher`), đọc current workspace + ad accounts từ `useKeys()`, render 2 trigger nhỏ (workspace + account) mở dropdown/popover Radix, plus env chip read-only. Wire vào `ChatSidebar.tsx` (thay 2 imports cũ → 1). Không sửa `TeamSwitcher` / `AccountSelector` (vẫn dùng nơi khác).

**Tech Stack:** React 19, Next.js 15, shadcn (Radix DropdownMenu + Popover + Command + Tooltip), `useApiWorkspace`, `useKeys`, vitest + @testing-library/react.

**Spec reference:** `docs/superpowers/specs/2026-05-08-chat-context-breadcrumb-design.md`

---

## File Structure

| Action | Path | Responsibility |
|---|---|---|
| Create | `src/features/global-chat/shell/ChatContextBreadcrumb.tsx` | Full component (~180 LOC): fetch workspace list, render 3 elements (workspace breadcrumb + account breadcrumb + env chip), handle click → switch via `document.location.href` |
| Create | `src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx` | Render tests cho env chip variants + fallback states |
| Modify | `src/features/global-chat/shell/ChatSidebar.tsx` | Replace 2 imports + 2 JSX components in `SidebarHeader` với `<ChatContextBreadcrumb />` |

---

### Task 1: Component skeleton + env chip logic (TDD)

**Files:**
- Create: `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`
- Create: `src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx`

- [ ] **Step 1: Write the failing test for env chip rendering**

Create file `src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChatContextBreadcrumb } from "./ChatContextBreadcrumb";

const mockState = {
  keys: { workspace: undefined as any, adAccounts: [] as any[] },
};

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: mockState.keys, setKeys: vi.fn() }),
}));

vi.mock("@/lib/hooks/use-api-workspace", () => ({
  useApiWorkspace: () => ({
    getListWorkspaces: vi.fn().mockResolvedValue({ workspaces: [] }),
  }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/chat",
  useRouter: () => ({ push: vi.fn() }),
}));

const ORIGINAL_ENV = process.env.NEXT_PUBLIC_ENVIRONMENT;

beforeEach(() => {
  vi.useFakeTimers();
  mockState.keys = { workspace: undefined, adAccounts: [] };
});

afterEach(() => {
  vi.useRealTimers();
  process.env.NEXT_PUBLIC_ENVIRONMENT = ORIGINAL_ENV;
});

describe("ChatContextBreadcrumb — env chip", () => {
  it("renders 'qc' chip with muted styling for qc env", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    render(<ChatContextBreadcrumb />);
    const chip = screen.getByTestId("chat-context-env-chip");
    expect(chip).toHaveTextContent("qc");
    expect(chip.className).toContain("text-muted-foreground");
  });

  it("renders 'prod' chip with primary styling for production env", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "production";
    render(<ChatContextBreadcrumb />);
    const chip = screen.getByTestId("chat-context-env-chip");
    expect(chip).toHaveTextContent("prod");
    expect(chip.className).toContain("text-primary");
  });

  it("renders 'dev' chip for development env", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "development";
    render(<ChatContextBreadcrumb />);
    const chip = screen.getByTestId("chat-context-env-chip");
    expect(chip).toHaveTextContent("dev");
  });

  it("hides env chip when NEXT_PUBLIC_ENVIRONMENT is not set", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "";
    render(<ChatContextBreadcrumb />);
    expect(screen.queryByTestId("chat-context-env-chip")).toBeNull();
  });
});

describe("ChatContextBreadcrumb — fallback states", () => {
  it("shows 'Loading…' when workspace is not yet populated", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    render(<ChatContextBreadcrumb />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx`
Expected: FAIL with "Cannot find module './ChatContextBreadcrumb'"

- [ ] **Step 3: Create minimal ChatContextBreadcrumb component to pass tests**

Create `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`:

```tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { WorkspaceConfig } from "@/lib/types";

function normalizeEnv(env: string): string {
  if (env === "production") return "prod";
  if (env === "development") return "dev";
  return env;
}

function envChipClass(env: string): string {
  return env === "production"
    ? "border-primary/30 bg-primary/10 text-primary"
    : "border-muted-foreground/30 bg-muted text-muted-foreground";
}

export function ChatContextBreadcrumb() {
  const { keys } = useKeys();
  const env = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
  const workspace = keys.workspace;

  return (
    <div className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-muted-foreground">
      {!workspace ? (
        <span className="italic">Loading…</span>
      ) : (
        <span className="truncate max-w-[120px]">{workspace.name}</span>
      )}
      {env && (
        <span
          data-testid="chat-context-env-chip"
          className={cn(
            "ml-auto rounded-full border px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider shrink-0",
            envChipClass(env),
          )}
          title={env}
        >
          {normalizeEnv(env)}
        </span>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx`
Expected: PASS — 5 tests passing.

- [ ] **Step 5: TS check**

Run: `npx tsc --noEmit 2>&1 | grep -E "ChatContextBreadcrumb"`
Expected: empty (no errors).

- [ ] **Step 6: Commit**

```bash
git add src/features/global-chat/shell/ChatContextBreadcrumb.tsx src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx
git commit -m "feat(global-chat): scaffold ChatContextBreadcrumb with env chip"
```

---

### Task 2: Workspace breadcrumb segment + dropdown switcher

**Files:**
- Modify: `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`

- [ ] **Step 1: Add workspace fetch + dropdown trigger**

Replace contents of `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`:

```tsx
"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import Image from "next/image";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { WorkspaceConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

function normalizeEnv(env: string): string {
  if (env === "production") return "prod";
  if (env === "development") return "dev";
  return env;
}

function envChipClass(env: string): string {
  return env === "production"
    ? "border-primary/30 bg-primary/10 text-primary"
    : "border-muted-foreground/30 bg-muted text-muted-foreground";
}

const SEGMENT_CLASS =
  "inline-flex max-w-[120px] items-center gap-1 truncate rounded px-1.5 py-0.5 text-xs hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

export function ChatContextBreadcrumb() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspaceCode = searchParams.get("workspaceCode") ?? "";

  const { keys, setKeys } = useKeys();
  const { getListWorkspaces } = useApiWorkspace();

  const [listWorkspace, setListWorkspace] = useState<WorkspaceConfig[]>([]);
  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (!inited) setInited(true);
  }, [inited]);

  useEffect(() => {
    if (!inited) return;
    const fetchList = async () => {
      const responseData = await getListWorkspaces({ position: "team", limit: 9999 });
      const list: WorkspaceConfig[] = responseData?.workspaces
        ? responseData.workspaces.filter((w: WorkspaceConfig) => w.isActive)
        : [];
      list.sort((a, b) => (a.name === b.name ? 0 : a.name < b.name ? -1 : 1));
      setListWorkspace(list);

      if (workspaceCode === "") {
        const ws = list[0];
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
          const url = new URL(window.location.href);
          url.searchParams.set("workspaceCode", ws.workspaceCode);
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      } else {
        const ws = list.find((w) => w.workspaceCode === workspaceCode);
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      }
    };
    const id = setTimeout(fetchList, 1000);
    return () => clearTimeout(id);
  }, [inited, workspaceCode]);

  const handleChangeWorkspace = (code: string) => {
    const ws = listWorkspace.find((w) => w.workspaceCode === code);
    if (!ws) return;
    setKeys((prev) => ({ ...prev, workspace: ws }));
    const inLegacy = !pathname || pathname === "/" || pathname.startsWith("/fb/") || pathname.startsWith("/gg/");
    const url = inLegacy ? `/?workspaceCode=${code}` : `${pathname}?workspaceCode=${code}`;
    document.location.href = url;
  };

  const env = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
  const workspace = keys.workspace;

  return (
    <div className="flex items-center gap-1 px-2 py-1.5 text-xs text-muted-foreground">
      {!workspace ? (
        <span className="italic">Loading…</span>
      ) : (
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger className={SEGMENT_CLASS} aria-label="Switch workspace">
                <span className="truncate">{workspace.name}</span>
                <ChevronDownIcon className="size-3 opacity-60 shrink-0" />
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{workspace.name}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="start" className="min-w-56">
            <DropdownMenuLabel className="text-muted-foreground text-xs">Workspaces</DropdownMenuLabel>
            {listWorkspace.map((ws) => (
              <DropdownMenuItem
                key={ws.workspaceCode}
                onClick={() => handleChangeWorkspace(ws.workspaceCode)}
                className="gap-2 p-2 text-xs"
              >
                <div className="flex size-5 items-center justify-center rounded-sm border">
                  <Image src="/assets/images/zps_icon_square.png" alt="ZPS" width={16} height={16} />
                </div>
                {ws.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {env && (
        <span
          data-testid="chat-context-env-chip"
          className={cn(
            "ml-auto rounded-full border px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider shrink-0",
            envChipClass(env),
          )}
          title={env}
        >
          {normalizeEnv(env)}
        </span>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Run tests to verify still pass**

Run: `npx vitest run src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx`
Expected: PASS — 5 tests still passing.

- [ ] **Step 3: TS check**

Run: `npx tsc --noEmit 2>&1 | grep -E "ChatContextBreadcrumb"`
Expected: empty.

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/shell/ChatContextBreadcrumb.tsx
git commit -m "feat(global-chat): add workspace breadcrumb dropdown to ChatContextBreadcrumb"
```

---

### Task 3: Account breadcrumb segment + popover switcher

**Files:**
- Modify: `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`

- [ ] **Step 1: Add account segment with Popover + Command**

In `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`:

1. Add imports at the top of the import block (after existing UI imports):

```tsx
import { CheckIcon } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FacebookIcon, GoogleAdsIcon } from "@/components/custom/icons";
import { AdAccountConfig } from "@/lib/types";
```

2. Add this handler inside the component body, after `handleChangeWorkspace`:

```tsx
  const adAccountId = searchParams.get("adAccountId") ?? "";
  const adAccountsAll = workspace?.manageAdAccounts ?? [];
  const adAccountsAllowed = keys.adAccounts ?? [];
  const adAccountsList = adAccountsAll.filter((a) =>
    adAccountsAllowed.length === 0 ? true : adAccountsAllowed.some((ok) => ok.adAccountId === a.id),
  );
  const selectedAccount = adAccountsList.find((a) => a.id === adAccountId) ?? adAccountsList[0];

  const handleChangeAccount = (account: { id: string; type: string }) => {
    const platform = account.type === "facebook" ? "fb" : account.type === "google" ? "gg" : "fb";
    const inLegacy = !pathname || pathname === "/" || pathname.startsWith("/fb/") || pathname.startsWith("/gg/");
    const wsCode = workspace?.workspaceCode ?? "";
    const url = inLegacy
      ? `/${platform}/campaigns/?workspaceCode=${wsCode}&adAccountId=${account.id}`
      : `${pathname}?workspaceCode=${wsCode}&adAccountId=${account.id}`;
    document.location.href = url;
  };

  const renderPlatformIcon = (type: string, size = 12) => {
    if (type === "facebook") return <FacebookIcon size={size} />;
    if (type === "google") return <GoogleAdsIcon size={size} />;
    return null;
  };
```

3. Replace the JSX block between the workspace `</DropdownMenu>` close and the env-chip `{env && ...}` with:

```tsx
      {workspace && (
        <>
          <span className="opacity-30 select-none">/</span>
          {selectedAccount ? (
            <Popover>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger className={SEGMENT_CLASS} aria-label="Switch ad account">
                    {renderPlatformIcon(selectedAccount.type)}
                    <span className="truncate">{selectedAccount.name}</span>
                    <ChevronDownIcon className="size-3 opacity-60 shrink-0" />
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent>{selectedAccount.name}</TooltipContent>
              </Tooltip>
              <PopoverContent align="start" className="w-[260px] p-0">
                <Command>
                  <CommandList>
                    <CommandGroup heading="Ad Accounts">
                      {adAccountsList.map((account) => (
                        <CommandItem
                          key={account.id}
                          value={`${account.name} ${account.id}`}
                          onSelect={() => handleChangeAccount(account)}
                          className="text-xs"
                        >
                          {renderPlatformIcon(account.type)}
                          <span className="truncate">{account.name}</span>
                          <CheckIcon
                            className={cn(
                              "ml-auto size-3",
                              selectedAccount?.id === account.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                    <CommandEmpty>No accounts found.</CommandEmpty>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          ) : (
            <span className="italic opacity-60">Select account…</span>
          )}
        </>
      )}
```

- [ ] **Step 2: Add test for account segment fallback**

Append to `src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx` (uses the same `mockState` declared at the top of the file):

```tsx
describe("ChatContextBreadcrumb — account segment", () => {
  it("shows 'Select account…' when workspace has no ad accounts", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    mockState.keys = {
      workspace: {
        workspaceCode: "ws_1",
        name: "Test WS",
        manageAdAccounts: [],
      } as any,
      adAccounts: [],
    };
    render(<ChatContextBreadcrumb />);
    expect(screen.getByText("Select account…")).toBeInTheDocument();
  });

  it("shows account name with platform icon when account is selected", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    mockState.keys = {
      workspace: {
        workspaceCode: "ws_1",
        name: "Test WS",
        manageAdAccounts: [
          { id: "act_1", name: "Account One", type: "facebook" },
        ],
      } as any,
      adAccounts: [{ adAccountId: "act_1" } as any],
    };
    render(<ChatContextBreadcrumb />);
    expect(screen.getByText("Account One")).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run tests to verify pass**

Run: `npx vitest run src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx`
Expected: PASS — 7 tests passing.

- [ ] **Step 4: TS check**

Run: `npx tsc --noEmit 2>&1 | grep -E "ChatContextBreadcrumb"`
Expected: empty.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/ChatContextBreadcrumb.tsx src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx
git commit -m "feat(global-chat): add account breadcrumb popover to ChatContextBreadcrumb"
```

---

### Task 4: Wire into ChatSidebar (replace TeamSwitcher + AccountSelector)

**Files:**
- Modify: `src/features/global-chat/shell/ChatSidebar.tsx`

- [ ] **Step 1: Replace imports**

In `src/features/global-chat/shell/ChatSidebar.tsx`, replace lines 20-21:

```tsx
import TeamSwitcher from "@/components/team-switcher";
import { AccountSelector } from "@/components/custom/account-selector";
```

with:

```tsx
import { ChatContextBreadcrumb } from "./ChatContextBreadcrumb";
```

- [ ] **Step 2: Replace SidebarHeader content**

Replace lines 41-44 (the `<SidebarHeader>` block) from:

```tsx
      <SidebarHeader>
        <TeamSwitcher />
        <AccountSelector />
      </SidebarHeader>
```

to:

```tsx
      <SidebarHeader>
        <ChatContextBreadcrumb />
      </SidebarHeader>
```

- [ ] **Step 3: TS check**

Run: `npx tsc --noEmit 2>&1 | grep -E "ChatSidebar|ChatContextBreadcrumb"`
Expected: empty.

- [ ] **Step 4: Manual browser verification**

Make sure dev server is running: `tail -5 /tmp/nextjs-dev.log` — should show recent compile.

Open `http://localhost:3000/chat`. Verify:
1. Sidebar header is one short row (~32px tall) — much shorter than before
2. See `[workspace name] / [icon][account name]   [qc]` in the header
3. Click workspace text → DropdownMenu opens with workspace list
4. Click account text → Popover opens with ad account list
5. Click another account → page reloads with new `adAccountId` in URL
6. Hover workspace/account text → tooltip after ~500ms shows full name
7. Env chip shows "qc" in muted style
8. Chat list (search, New Chat, sessions) renders normally below

- [ ] **Step 5: Run all global-chat tests to confirm no regression**

Run: `npx vitest run src/features/global-chat/`
Expected: all tests pass (including the 7 new ChatContextBreadcrumb tests + existing ones).

- [ ] **Step 6: Commit**

```bash
git add src/features/global-chat/shell/ChatSidebar.tsx
git commit -m "refactor(global-chat): collapse sidebar dropdowns into ChatContextBreadcrumb

Replaces full TeamSwitcher + AccountSelector cards in /chat sidebar header
with the compact breadcrumb component (workspace / account + env chip).
Saves ~50px vertical space; switching still available via click-to-expand."
```

---

### Task 5: Final verification + push

- [ ] **Step 1: Inspect git log**

Run: `git log --oneline origin/develop..HEAD`
Expected: 4 commits (Tasks 1-4).

- [ ] **Step 2: Inspect git status**

Run: `git status`
Expected: clean working tree (all committed).

- [ ] **Step 3: Push to origin**

Run: `git push origin develop`
Expected: push successful.

- [ ] **Step 4: Done — confirm with user**

Visit `http://localhost:3000/chat` one more time, snapshot/screenshot the new compact header, and confirm with user.

---

## Verification (end-to-end)

| Check | Command / Action | Expected |
|---|---|---|
| Unit tests pass | `npx vitest run src/features/global-chat/shell/ChatContextBreadcrumb.test.tsx` | 7/7 passing |
| Other global-chat tests don't regress | `npx vitest run src/features/global-chat/` | all passing |
| TypeScript clean | `npx tsc --noEmit 2>&1 \| grep -E "ChatContextBreadcrumb\|ChatSidebar"` | empty output |
| Sidebar visual | Open `/chat`, compare to `before` screenshot | one-line breadcrumb instead of two cards |
| Workspace switch | Click workspace text → pick another | URL `?workspaceCode=` updates, page reloads |
| Account switch | Click account text → pick another | URL `?workspaceCode=&adAccountId=` updates, page reloads |
| Tooltip on hover | Hover each segment | full name appears after ~500ms |
| Env chip | Inspect chip in sidebar header | `qc` muted in QC env, `prod` primary in production |
| Truncation | Open chat with long workspace/account name (40+ chars) | text ellipsizes at 120px, layout unchanged |
| App sidebar regression | Visit `/fb/campaigns` and `/profile/configuration` | original `TeamSwitcher` + `AccountSelector` still render unchanged |

## Out of scope (explicitly not in this plan)

- Refactor `TeamSwitcher` / `AccountSelector` into reusable trigger primitives — separate cleanup, not blocking
- Add search to account picker (current AccountSelector already lacks it; spec says match)
- Mobile-specific layout — sidebar not optimized for mobile in current codebase
- Persist last-used workspace/account beyond URL params

## References

- Spec: `docs/superpowers/specs/2026-05-08-chat-context-breadcrumb-design.md`
- Original components (untouched, used elsewhere):
  - `src/components/team-switcher.tsx`
  - `src/components/custom/account-selector.tsx`
- Wire-up target: `src/features/global-chat/shell/ChatSidebar.tsx:41-44`
