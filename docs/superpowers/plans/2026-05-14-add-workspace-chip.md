# Workspace chip on `/chat` composer — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a workspace switcher chip to the `/chat` composer that writes through `useV2Scope().setScope` (single source of truth for BE message context), with cascade-clear of stale `agentScope` fields and a confirm dialog when switching mid-conversation.

**Architecture:** New `WorkspaceChip` component lives next to `GameChip` / `AdAccountChip` in `ScopeChipPopovers.tsx`. State flows: user picks → if mid-session AND workspace differs, open `AlertDialog`; confirm → call `onSessionReset()` then `useV2Scope.setScope(code)`. `ScopeChips.tsx` owns a `useEffect` bridge that clears `agentScope.{gameSlug,adAccountIds,campaignIds}` when V2 `selectedWorkspaceCode` changes. `ChatShell.tsx` plumbs `hasActiveSession` + `onSessionReset` props.

**Tech Stack:** React 18, Next.js App Router, Vitest + Testing Library, shadcn-ui (`AlertDialog`, `Command`, `Popover`), lucide-react icons.

**Spec:** `docs/superpowers/specs/2026-05-14-add-workspace-chip-design.md`

---

## File Map

| Path | Action | Responsibility |
|---|---|---|
| `src/features/global-chat/shell/ScopeChipPopovers.tsx` | Modify | Add `WorkspaceChip` (popover + `AlertDialog`); update file-level comment removing "Workspace chip is intentionally absent" |
| `src/features/global-chat/shell/ScopeChips.tsx` | Modify | Accept `hasActiveSession` / `onSessionReset` props; mount `WorkspaceChip` first; add cascade-bridge `useEffect`; update file-level comment |
| `src/features/global-chat/shell/ChatShell.tsx` | Modify | Pass props to `<ScopeChips>` at line 709 area |
| `src/features/global-chat/shell/ScopeChips.test.tsx` | Create | 8 Vitest cases covering label, popover list, pick same/different, confirm/cancel, cascade bridge |

---

## Task 1 — Test harness + `WorkspaceChip` skeleton (rendering only)

**Goal:** Render the chip showing the resolved workspace label; popover lists all `workspaceOptions` with a `CheckIcon` next to the active one.

**Files:**
- Create: `src/features/global-chat/shell/ScopeChips.test.tsx`
- Modify: `src/features/global-chat/shell/ScopeChipPopovers.tsx`
- Modify: `src/features/global-chat/shell/ScopeChips.tsx`

- [ ] **Step 1.1: Create the test file with mocks + 2 rendering tests**

Create `src/features/global-chat/shell/ScopeChips.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScopeChips } from "./ScopeChips";

const v2ScopeMock = vi.hoisted(() => ({
  selectedWorkspaceCode: "ws_a",
  selectedAdAccountId: "act_1",
  workspaceOptions: [
    { workspaceCode: "ws_a", label: "Workspace A" },
    { workspaceCode: "ws_b", label: "Workspace B" },
  ],
  adAccountOptionsByWorkspace: { ws_a: [], ws_b: [] },
  gameOptions: [],
  hasCrossWorkspaceScope: true,
  resolveWorkspaceLabel: (code: string) =>
    code === "ws_a" ? "Workspace A" : code === "ws_b" ? "Workspace B" : code,
  resolveAdAccountLabel: (id: string) => id,
  setScope: vi.fn(),
}));

const agentScopeMock = vi.hoisted(() => ({
  scope: {
    activeAgentId: "generalist",
    workspaceCode: null,
    gameSlug: null,
    adAccountIds: [],
    campaignIds: [],
    metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  setScope: vi.fn(),
  setActiveAgent: vi.fn(),
  clearAgent: vi.fn(),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => v2ScopeMock,
}));

vi.mock("../lib/use-agent-scope", () => ({
  useAgentScope: () => agentScopeMock,
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: { manageAdAccounts: [], manageGames: [] }, games: [] } }),
}));

beforeEach(() => {
  v2ScopeMock.selectedWorkspaceCode = "ws_a";
  v2ScopeMock.setScope.mockReset();
  agentScopeMock.setScope.mockReset();
});

describe("ScopeChips · WorkspaceChip", () => {
  it("renders the resolved label of the selected workspace", () => {
    render(<ScopeChips />);
    expect(screen.getByRole("button", { name: /Edit Workspace/i })).toHaveTextContent(
      "Workspace A",
    );
  });

  it("popover lists all workspaces and marks the active one with a CheckIcon", () => {
    render(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const items = screen.getAllByRole("option");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Workspace A");
    expect(items[1]).toHaveTextContent("Workspace B");
    // Active item carries the CheckIcon — assert via lucide's data attribute.
    expect(items[0].querySelector("[data-lucide='check'], svg.lucide-check")).not.toBeNull();
    expect(items[1].querySelector("[data-lucide='check'], svg.lucide-check")).toBeNull();
  });
});
```

- [ ] **Step 1.2: Run tests, confirm they fail with "WorkspaceChip is not defined" or similar**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: FAIL — either the import resolves to a chip that doesn't include workspace, or `getByRole("button", { name: /Edit Workspace/i })` throws because no such button exists.

- [ ] **Step 1.3: Add `WorkspaceChip` to `ScopeChipPopovers.tsx`**

Open `src/features/global-chat/shell/ScopeChipPopovers.tsx`. Add `Building2Icon` and `CheckIcon` to the lucide import, then append the component **before** the existing `GameChip` export (alphabetical order is not the rule here — keep `WorkspaceChip` first to mirror UI order):

```tsx
import {
  Building2Icon,
  CheckIcon,
  GamepadIcon,
  MegaphoneIcon,
  PlusIcon,
  WalletIcon,
  XIcon,
} from "lucide-react";

// ... existing imports stay ...

/**
 * Workspace chip — first in the strip. Drives `useV2Scope().setScope`
 * directly so the BE message body (which reads `selectedWorkspaceCode`
 * from useV2Scope) always agrees with the chip the user sees.
 * agentScope.workspaceCode stays as a dead field for backwards
 * compatibility with the Schedule modal snapshot path.
 */
export function WorkspaceChip() {
  const { selectedWorkspaceCode, workspaceOptions, setScope, resolveWorkspaceLabel } =
    useV2Scope();
  const [open, setOpen] = useState(false);

  const hasSelection = selectedWorkspaceCode.length > 0;
  const activeLabel = hasSelection ? resolveWorkspaceLabel(selectedWorkspaceCode) : "Workspace";

  return (
    <ChipPopover
      open={open}
      onOpenChange={setOpen}
      filled={hasSelection}
      icon={<Building2Icon className="size-3.5" />}
      label={activeLabel}
      emptyLabel="Workspace"
    >
      <Command>
        <CommandInput placeholder="Tìm workspace…" />
        <CommandList>
          <CommandEmpty>Không có workspace nào.</CommandEmpty>
          <CommandGroup>
            {workspaceOptions.map((w) => (
              <CommandItem
                key={w.workspaceCode}
                value={`${w.label} ${w.workspaceCode}`}
                onSelect={() => {
                  setScope(w.workspaceCode);
                  setOpen(false);
                }}
              >
                <span className="flex-1">{w.label}</span>
                {w.workspaceCode === selectedWorkspaceCode && (
                  <CheckIcon className="size-3.5 opacity-60" />
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </ChipPopover>
  );
}
```

Also update the file-level comment block (lines 28–38 area) — replace:

```tsx
/**
 * Refined-minimalism scope chips. Each scope dimension owns a tiny popover
 * trigger — empty state is a dashed-border "+" prompt; filled state is a
 * solid pill with an inline ✕ to clear. Click the body to edit (autocomplete
 * Command primitive). No drawer, no aggregated [Context] button — every
 * action is in-flow and reachable by keyboard.
 *
 * Workspace chip is intentionally absent: workspace context is taken from
 * shared /v2 scope provider (team-wide / cross-workspace) and shipped on
 * the body automatically.
 */
```

with:

```tsx
/**
 * Refined-minimalism scope chips. Each scope dimension owns a tiny popover
 * trigger — empty state is a dashed-border "+" prompt; filled state is a
 * solid pill with an inline ✕ to clear. Click the body to edit (autocomplete
 * Command primitive). No drawer, no aggregated [Context] button — every
 * action is in-flow and reachable by keyboard.
 *
 * WorkspaceChip leads the strip and drives `useV2Scope().setScope`. The
 * other chips refresh from V2 when the workspace changes. agentScope is
 * kept as a localStorage cache the Schedule modal still snapshots from.
 */
```

- [ ] **Step 1.4: Mount `WorkspaceChip` first in `ScopeChips.tsx`**

Open `src/features/global-chat/shell/ScopeChips.tsx` and replace the entire body:

```tsx
"use client";

import {
  AdAccountChip,
  CampaignChip,
  GameChip,
  WorkspaceChip,
} from "./ScopeChipPopovers";

/**
 * Composer scope strip — four chip-only popover editors arranged in the
 * data hierarchy: workspace → game → ad-account → campaign. Each chip
 * owns its own state + autocomplete (see ScopeChipPopovers). Workspace
 * is the source-of-truth chip driving useV2Scope.setScope; the rest
 * read derived options from useV2Scope.
 */
export function ScopeChips() {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <WorkspaceChip />
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
```

- [ ] **Step 1.5: Run tests, confirm they pass**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: PASS — both rendering tests green.

- [ ] **Step 1.6: Commit**

```bash
git add src/features/global-chat/shell/ScopeChipPopovers.tsx \
        src/features/global-chat/shell/ScopeChips.tsx \
        src/features/global-chat/shell/ScopeChips.test.tsx
git commit -m "feat(global-chat): WorkspaceChip skeleton wired to useV2Scope"
```

---

## Task 2 — Pick logic without active session (silent setScope path)

**Goal:** Picking the active workspace is a no-op; picking a different workspace with no active session calls `useV2Scope.setScope` directly (no dialog).

**Files:**
- Modify: `src/features/global-chat/shell/ScopeChips.test.tsx`
- Modify: `src/features/global-chat/shell/ScopeChipPopovers.tsx`

- [ ] **Step 2.1: Add 2 test cases to `ScopeChips.test.tsx`**

Append inside `describe("ScopeChips · WorkspaceChip", () => { ... })`:

```tsx
  it("picking the same workspace is a no-op (no setScope, popover closes)", () => {
    render(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const activeItem = screen.getAllByRole("option")[0];
    expect(activeItem).toHaveTextContent("Workspace A");
    fireEvent.click(activeItem);
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
  });

  it("picking a different workspace with no active session calls setScope silently", () => {
    render(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const otherItem = screen.getAllByRole("option")[1];
    fireEvent.click(otherItem);
    expect(v2ScopeMock.setScope).toHaveBeenCalledExactlyOnceWith("ws_b");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
```

- [ ] **Step 2.2: Run tests, confirm the 2 new cases fail**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: FAIL — current implementation calls `setScope` even for the active workspace (no guard), so the no-op test fails.

- [ ] **Step 2.3: Refactor `WorkspaceChip` with `handlePick`**

In `src/features/global-chat/shell/ScopeChipPopovers.tsx`, replace the inline `onSelect` body in `WorkspaceChip` with a `handlePick` helper:

```tsx
export function WorkspaceChip() {
  const { selectedWorkspaceCode, workspaceOptions, setScope, resolveWorkspaceLabel } =
    useV2Scope();
  const [open, setOpen] = useState(false);

  const hasSelection = selectedWorkspaceCode.length > 0;
  const activeLabel = hasSelection ? resolveWorkspaceLabel(selectedWorkspaceCode) : "Workspace";

  const handlePick = (code: string) => {
    setOpen(false);
    if (code === selectedWorkspaceCode) return;
    setScope(code);
  };

  return (
    <ChipPopover
      open={open}
      onOpenChange={setOpen}
      filled={hasSelection}
      icon={<Building2Icon className="size-3.5" />}
      label={activeLabel}
      emptyLabel="Workspace"
    >
      <Command>
        <CommandInput placeholder="Tìm workspace…" />
        <CommandList>
          <CommandEmpty>Không có workspace nào.</CommandEmpty>
          <CommandGroup>
            {workspaceOptions.map((w) => (
              <CommandItem
                key={w.workspaceCode}
                value={`${w.label} ${w.workspaceCode}`}
                onSelect={() => handlePick(w.workspaceCode)}
              >
                <span className="flex-1">{w.label}</span>
                {w.workspaceCode === selectedWorkspaceCode && (
                  <CheckIcon className="size-3.5 opacity-60" />
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </ChipPopover>
  );
}
```

- [ ] **Step 2.4: Run tests, confirm all 4 pass**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: PASS — both pick-logic tests green, no regression on rendering tests.

- [ ] **Step 2.5: Commit**

```bash
git add src/features/global-chat/shell/ScopeChipPopovers.tsx \
        src/features/global-chat/shell/ScopeChips.test.tsx
git commit -m "feat(global-chat): WorkspaceChip pick logic (same = no-op, different = setScope)"
```

---

## Task 3 — Confirm dialog when switching mid-conversation

**Goal:** Add `hasActiveSession` + `onSessionReset` props. When both are set and the user picks a different workspace, open an `AlertDialog`; confirm commits, cancel does nothing.

**Files:**
- Modify: `src/features/global-chat/shell/ScopeChipPopovers.tsx`
- Modify: `src/features/global-chat/shell/ScopeChips.tsx`
- Modify: `src/features/global-chat/shell/ScopeChips.test.tsx`

- [ ] **Step 3.1: Add 3 test cases for dialog flow**

Replace the entire `describe(...)` block with the version below — note the new `renderChips()` helper so each test can pass props:

```tsx
function renderChips(props: { hasActiveSession?: boolean; onSessionReset?: () => void } = {}) {
  return render(<ScopeChips {...props} />);
}

describe("ScopeChips · WorkspaceChip", () => {
  it("renders the resolved label of the selected workspace", () => {
    renderChips();
    expect(screen.getByRole("button", { name: /Edit Workspace/i })).toHaveTextContent(
      "Workspace A",
    );
  });

  it("popover lists all workspaces and marks the active one with a CheckIcon", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const items = screen.getAllByRole("option");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Workspace A");
    expect(items[1]).toHaveTextContent("Workspace B");
    expect(items[0].querySelector("[data-lucide='check'], svg.lucide-check")).not.toBeNull();
    expect(items[1].querySelector("[data-lucide='check'], svg.lucide-check")).toBeNull();
  });

  it("picking the same workspace is a no-op (no setScope, popover closes)", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[0]);
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
  });

  it("picking a different workspace with no active session calls setScope silently", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    expect(v2ScopeMock.setScope).toHaveBeenCalledExactlyOnceWith("ws_b");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("picking a different workspace with an active session opens the AlertDialog and does NOT call setScope yet", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
    expect(onSessionReset).not.toHaveBeenCalled();
  });

  it("confirming the dialog calls onSessionReset then setScope", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Đổi workspace$/i }));
    expect(onSessionReset).toHaveBeenCalledTimes(1);
    expect(v2ScopeMock.setScope).toHaveBeenCalledExactlyOnceWith("ws_b");
  });

  it("cancelling the dialog leaves selectedWorkspaceCode unchanged", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Huỷ/i }));
    expect(onSessionReset).not.toHaveBeenCalled();
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3.2: Run tests, confirm new dialog cases fail**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: FAIL — the dialog-related tests fail because no `AlertDialog` is rendered and `ScopeChips` does not accept the new props.

- [ ] **Step 3.3: Add props + `AlertDialog` to `WorkspaceChip`**

In `src/features/global-chat/shell/ScopeChipPopovers.tsx`, add the AlertDialog import at the top:

```tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
```

Replace the `WorkspaceChip` function with the version that handles the confirm flow:

```tsx
interface WorkspaceChipProps {
  hasActiveSession?: boolean;
  onSessionReset?: () => void;
}

export function WorkspaceChip({ hasActiveSession, onSessionReset }: WorkspaceChipProps) {
  const { selectedWorkspaceCode, workspaceOptions, setScope, resolveWorkspaceLabel } =
    useV2Scope();
  const [open, setOpen] = useState(false);
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const hasSelection = selectedWorkspaceCode.length > 0;
  const activeLabel = hasSelection ? resolveWorkspaceLabel(selectedWorkspaceCode) : "Workspace";

  const handlePick = (code: string) => {
    setOpen(false);
    if (code === selectedWorkspaceCode) return;
    if (hasActiveSession && onSessionReset) {
      setPendingCode(code);
      return;
    }
    setScope(code);
  };

  const commit = () => {
    if (!pendingCode) return;
    onSessionReset?.();
    setScope(pendingCode);
    setPendingCode(null);
  };

  return (
    <>
      <ChipPopover
        open={open}
        onOpenChange={setOpen}
        filled={hasSelection}
        icon={<Building2Icon className="size-3.5" />}
        label={activeLabel}
        emptyLabel="Workspace"
      >
        <Command>
          <CommandInput placeholder="Tìm workspace…" />
          <CommandList>
            <CommandEmpty>Không có workspace nào.</CommandEmpty>
            <CommandGroup>
              {workspaceOptions.map((w) => (
                <CommandItem
                  key={w.workspaceCode}
                  value={`${w.label} ${w.workspaceCode}`}
                  onSelect={() => handlePick(w.workspaceCode)}
                >
                  <span className="flex-1">{w.label}</span>
                  {w.workspaceCode === selectedWorkspaceCode && (
                    <CheckIcon className="size-3.5 opacity-60" />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </ChipPopover>

      <AlertDialog
        open={pendingCode != null}
        onOpenChange={(o) => {
          if (!o) setPendingCode(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Đổi workspace?</AlertDialogTitle>
            <AlertDialogDescription>
              Đổi workspace sẽ bắt đầu chat mới. Lịch sử hội thoại hiện tại được lưu lại trong sidebar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={commit}>Đổi workspace</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
```

- [ ] **Step 3.4: Plumb props through `ScopeChips.tsx`**

Replace `ScopeChips.tsx` body:

```tsx
"use client";

import {
  AdAccountChip,
  CampaignChip,
  GameChip,
  WorkspaceChip,
} from "./ScopeChipPopovers";

interface Props {
  hasActiveSession?: boolean;
  onSessionReset?: () => void;
}

/**
 * Composer scope strip — four chip-only popover editors arranged in the
 * data hierarchy: workspace → game → ad-account → campaign. WorkspaceChip
 * is the source-of-truth chip driving useV2Scope.setScope; the rest read
 * derived options from useV2Scope. Cascade-clear of stale agentScope
 * fields lives in this component (see Task 4).
 */
export function ScopeChips({ hasActiveSession, onSessionReset }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <WorkspaceChip hasActiveSession={hasActiveSession} onSessionReset={onSessionReset} />
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
```

- [ ] **Step 3.5: Run tests, confirm all 7 pass**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: PASS — all 7 cases (2 rendering + 2 pick + 3 dialog) green.

- [ ] **Step 3.6: Commit**

```bash
git add src/features/global-chat/shell/ScopeChipPopovers.tsx \
        src/features/global-chat/shell/ScopeChips.tsx \
        src/features/global-chat/shell/ScopeChips.test.tsx
git commit -m "feat(global-chat): confirm dialog when switching workspace mid-session"
```

---

## Task 4 — Cascade-bridge `useEffect` in `ScopeChips.tsx`

**Goal:** When `useV2Scope().selectedWorkspaceCode` changes, clear `agentScope.gameSlug`, `agentScope.adAccountIds`, `agentScope.campaignIds`. Guard against firing on first mount.

**Files:**
- Modify: `src/features/global-chat/shell/ScopeChips.tsx`
- Modify: `src/features/global-chat/shell/ScopeChips.test.tsx`

- [ ] **Step 4.1: Add the cascade-bridge test**

Append inside the `describe` block:

```tsx
  it("cascade bridge: clears agentScope game/adAccount/campaign when V2 workspace changes", () => {
    const { rerender } = renderChips();
    expect(agentScopeMock.setScope).not.toHaveBeenCalled();
    // Simulate V2 workspace flipping to ws_b.
    v2ScopeMock.selectedWorkspaceCode = "ws_b";
    rerender(<ScopeChips />);
    expect(agentScopeMock.setScope).toHaveBeenCalledExactlyOnceWith({
      gameSlug: null,
      adAccountIds: [],
      campaignIds: [],
    });
  });

  it("cascade bridge: does NOT fire on initial mount", () => {
    renderChips();
    expect(agentScopeMock.setScope).not.toHaveBeenCalled();
  });
```

- [ ] **Step 4.2: Run tests, confirm the 2 new cases fail**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: FAIL — `agentScopeMock.setScope` is never called because the bridge does not exist yet.

- [ ] **Step 4.3: Add the bridge to `ScopeChips.tsx`**

Replace the body of `ScopeChips.tsx` again — add `useEffect`, `useRef`, `useV2Scope`, `useAgentScope` imports:

```tsx
"use client";

import { useEffect, useRef } from "react";

import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

import { useAgentScope } from "../lib/use-agent-scope";
import {
  AdAccountChip,
  CampaignChip,
  GameChip,
  WorkspaceChip,
} from "./ScopeChipPopovers";

interface Props {
  hasActiveSession?: boolean;
  onSessionReset?: () => void;
}

/**
 * Composer scope strip — four chip-only popover editors arranged in the
 * data hierarchy: workspace → game → ad-account → campaign. WorkspaceChip
 * is the source-of-truth chip driving useV2Scope.setScope; the rest read
 * derived options from useV2Scope. This component also owns the cascade
 * bridge: when V2 workspace changes, the dependent agentScope fields
 * (gameSlug, adAccountIds, campaignIds) are cleared so chip UI cannot
 * leak stale state from the previous workspace.
 */
export function ScopeChips({ hasActiveSession, onSessionReset }: Props) {
  const { selectedWorkspaceCode } = useV2Scope();
  const { setScope: setAgentScope } = useAgentScope();
  const prevWorkspaceRef = useRef(selectedWorkspaceCode);

  useEffect(() => {
    if (
      prevWorkspaceRef.current &&
      prevWorkspaceRef.current !== selectedWorkspaceCode
    ) {
      setAgentScope({ gameSlug: null, adAccountIds: [], campaignIds: [] });
    }
    prevWorkspaceRef.current = selectedWorkspaceCode;
  }, [selectedWorkspaceCode, setAgentScope]);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <WorkspaceChip hasActiveSession={hasActiveSession} onSessionReset={onSessionReset} />
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
```

- [ ] **Step 4.4: Run tests, confirm all 9 cases pass**

Run: `npx vitest run src/features/global-chat/shell/ScopeChips.test.tsx`
Expected: PASS — both cascade tests green, no regression on the 7 earlier cases.

- [ ] **Step 4.5: Commit**

```bash
git add src/features/global-chat/shell/ScopeChips.tsx \
        src/features/global-chat/shell/ScopeChips.test.tsx
git commit -m "feat(global-chat): cascade-clear agentScope on V2 workspace change"
```

---

## Task 5 — Wire `ChatShell` mount-site props

**Goal:** Pass `hasActiveSession={messages.length > 0}` + `onSessionReset={handleNewChat}` into `<ScopeChips>` so the dialog gate actually triggers in production.

**Files:**
- Modify: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 5.1: Locate the `<ScopeChips />` usage**

Open `src/features/global-chat/shell/ChatShell.tsx` and find line 709 area:

```tsx
chipArea={
  <div className="flex flex-wrap items-center gap-2 px-3 py-2">
    <AgentChip />
    <ScopeChips />
  </div>
}
```

Verify that `messages` (or its equivalent) and `handleNewChat` are in scope at this site. They should both be — `handleNewChat` is already passed to `ChatThread` at line 682 (`onNewChat={handleNewChat}`), and `messages` is the prop that drives `ChatThread`'s `isEmpty` calculation.

- [ ] **Step 5.2: Pass props to `<ScopeChips>`**

Replace the `chipArea` JSX block with:

```tsx
chipArea={
  <div className="flex flex-wrap items-center gap-2 px-3 py-2">
    <AgentChip />
    <ScopeChips
      hasActiveSession={messages.length > 0}
      onSessionReset={handleNewChat}
    />
  </div>
}
```

- [ ] **Step 5.3: Type-check the change**

Run: `npx tsc --noEmit`
Expected: PASS — no type errors. If `messages` or `handleNewChat` is not directly in scope at this line, surface that in chat with a snippet and we'll plumb the right variable.

- [ ] **Step 5.4: Re-run the chip test file and the existing chat tests**

Run: `npx vitest run src/features/global-chat`
Expected: PASS — no regressions across `global-chat` tests.

- [ ] **Step 5.5: Manual smoke test**

Run: `npm run dev`
Open `/chat`. Verify:
- Workspace chip appears first in the strip with the current workspace label.
- Click chip → popover lists workspaces, CheckIcon next to the active one.
- Empty chat: pick a different workspace → silent switch, game/ad-account chips reset to dashed empty state.
- Send 1 message, then pick a different workspace → confirm dialog appears. Confirm → new chat session + scope switches. Cancel → no change.
- Pick the active workspace → popover closes, nothing changes.

- [ ] **Step 5.6: Commit**

```bash
git add src/features/global-chat/shell/ChatShell.tsx
git commit -m "feat(global-chat): wire ChatShell hasActiveSession + onSessionReset to ScopeChips"
```

---

## Final verification

- [ ] **Run the full global-chat test suite one more time**

Run: `npx vitest run src/features/global-chat`
Expected: all green, including ScheduleWizardModal (which mocks `ScopeChipPopovers` and may need adjusting if a new export breaks the mock — see note below).

**Known mock surface to check:** `src/features/global-chat/shell/ScheduleWizardModal.test.tsx:34-37` mocks `ScopeChipPopovers` with only `GameChip` and `AdAccountChip`. Adding `WorkspaceChip` and `CampaignChip` exports is fine because vitest mocks return whatever the factory returns — the test only renders inside the modal, which doesn't import `WorkspaceChip`. No change expected, but verify the test still passes.

- [ ] **Run typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Diff review against spec**

Re-read `docs/superpowers/specs/2026-05-14-add-workspace-chip-design.md` and the implementation diff. Confirm:
- Always-render rule (no `workspaceOptions.length > 1` guard)
- Cascade bridge fires only on real change (`prevWorkspaceRef.current && prev !== current`)
- Dialog gate uses both `hasActiveSession` AND `onSessionReset` (not just one)
- LOC delta is within the ~230 estimate (±15%); flag if higher

If everything matches → ready for PR.

---

## Self-review checklist (already performed)

- **Spec coverage:** every section in the spec maps to a task. Cascade → Task 4. Session continuity → Task 3. Visibility (always render) → Task 1 (no conditional return). Files table → Tasks 1-5.
- **Placeholders:** none. Every code block is the actual code to paste.
- **Type consistency:** `WorkspaceChipProps` defined once in `ScopeChipPopovers.tsx`; `Props` defined once in `ScopeChips.tsx`. Prop names match across tasks (`hasActiveSession`, `onSessionReset`).
- **Gap check:** schedule-modal sync and dead `agentScope.workspaceCode` cleanup are in the spec's "out of scope" list; no task needed.
