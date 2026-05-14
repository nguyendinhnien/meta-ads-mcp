# Workspace chip on `/chat` composer — design

**Date:** 2026-05-14
**Author:** niennd (with Claude)
**Branch:** `worktree-add-workspace-chip-v2-scope`
**Linear / PRD ref:** none yet (BA dispatch pending — Stage 0)
**Status:** Draft → awaiting user review

## Problem

The chat composer renders three scope chips today: `Game`, `Ad Account`, `Campaign`. There is **no workspace chip**, even though:

- Users with cross-workspace JWT scope (team leads, multi-workspace operators) can hold ad-accounts and games across multiple workspaces.
- BE already receives `workspace_code` on every chat message, sourced from `useV2Scope().selectedWorkspaceCode`.
- The dashboard header has a workspace switcher, but switching there forces the user to leave the chat surface.

Goal: let the user switch workspace **without leaving the chat composer**, with cascade behaviour that keeps the other chips consistent.

## Non-goals

- **Schedule modal sync**: persisting `workspaceCode` into `ScheduleSpec.scope` snapshot is out of scope. Schedules will continue to capture whatever the V2 resolver returned at save time. Track in Sprint+1 if needed.
- **Removing the dead `agentScope.workspaceCode` field**: keep the type/storage/cascade as-is to avoid breaking `reconcile` and the schedule modal snapshot path. Field stays a dead-write, same as `agentScope.adAccountIds` is today on `/chat`.

## Approach (option A — V2 resolver as source of truth)

Wire the chip to `useV2Scope().setScope(workspaceCode)` and read state from `useV2Scope().selectedWorkspaceCode` / `workspaceOptions`. This matches the existing pattern in `GameChip` and `AdAccountChip` (both already read from `useV2Scope` when `hasCrossWorkspaceScope` is true).

**Why A over alternatives B/C:**

| Option | Verdict | Reason |
|---|---|---|
| A — V2 resolver only | ✅ chosen | Consistent with current Game/AdAccount chips; cascade is free (`setScope` auto-picks `adAccounts[0]` of the new workspace); zero risk to Schedule modal. |
| B — write both `agentScope.workspaceCode` and V2 resolver | ✗ | Two sources of truth → drift between localStorage and V2 provider. |
| C — drop `agentScope.workspaceCode` entirely | ✗ | Breaks `ScheduleSpec.scope` snapshot and `reconcile()` guard; out-of-budget sprint risk. |

## UX contract

### Visibility rule

**Always render.** Per user decision 2026-05-14: the workspace chip is shown for every operator regardless of `workspaceOptions.length`, so the current workspace is always visible context next to the composer.

- Single-workspace user (`workspaceOptions.length === 1`): chip shows the only workspace's label. Popover renders one item, already highlighted with `CheckIcon`. Clicking the item is a no-op (already selected). No interaction feels "broken" — the user simply gets a visible confirmation of context.
- Cross-workspace user (`workspaceOptions.length >= 2`): chip shows the active workspace label, popover lets them switch.
- `workspaceOptions.length === 0` (no resolved workspace at all, e.g. provider still loading): chip renders the empty-state dashed pill with label `"Workspace"`. No popover content beyond the `CommandEmpty` fallback `"Không có workspace nào."` — guards against a render-time crash but should be effectively unreachable in practice (V2 provider falls back to legacy `keys.workspace?.workspaceCode`).

### Placement

First chip in the strip — `<WorkspaceChip />` before `<GameChip />`. Matches the data hierarchy: workspace → game → ad-account → campaign. Cascade flows left-to-right which mirrors the visual order.

### States

| State | Visual | Behaviour |
|---|---|---|
| Closed, workspace set | Solid pill with `Building2Icon` (lucide-react) + workspace label | Click → opens popover with workspace list |
| Closed, no workspace selected | Reuses existing dashed empty state from `ChipPopover` | (rarely seen — V2 provider always resolves a default) |
| Open | `Command` palette with workspace search + list | Selecting a workspace fires `setScope(code)`, closes popover |

No `onClear` on the workspace chip — clearing the workspace context would put the chat in an undefined state (no ad-account, no game, no message recipient). Workspace is always "filled".

### Cascade (MVP — in scope)

Selecting a new workspace calls `useV2Scope().setScope(newCode)`. V2 provider auto-picks `adAccounts[0]` and refreshes `gameOptions` / `adAccountOptionsByWorkspace`. But `agentScope.gameSlug` / `agentScope.adAccountIds` / `agentScope.campaignIds` live in `localStorage` and `setScope` does not touch them — without a bridge they go stale and `GameChip` would render last workspace's slug as a "filled" pill in the new workspace. That contradicts the chip's stated purpose ("tối ưu scope khi tương tác với agent"), so the bridge ships with MVP.

**Bridge** — one `useEffect` in `ScopeChips.tsx`:

```tsx
const { selectedWorkspaceCode } = useV2Scope();
const { setScope: setAgentScope } = useAgentScope();
const prevWorkspaceRef = useRef(selectedWorkspaceCode);
useEffect(() => {
  if (prevWorkspaceRef.current && prevWorkspaceRef.current !== selectedWorkspaceCode) {
    setAgentScope({ gameSlug: null, adAccountIds: [], campaignIds: [] });
  }
  prevWorkspaceRef.current = selectedWorkspaceCode;
}, [selectedWorkspaceCode, setAgentScope]);
```

`reconcile()` cannot do this work because it gates on `agentScope.workspaceCode` matching the permission view — and `agentScope.workspaceCode` is dead-write in option A. The bridge sidesteps reconcile entirely.

### Session continuity on workspace switch (MVP — in scope)

Per user decision 2026-05-14: switching workspace mid-conversation triggers a confirm dialog. Rationale — earlier turns reference workspace A's entities; sending a new turn with `workspace_code=B` while history references A confuses the agent.

**Rule:**

| Condition | Behaviour |
|---|---|
| `messages.length === 0` | Silent switch. No dialog. |
| `messages.length > 0` AND picked workspace ≠ current | `AlertDialog` (shadcn `@/components/ui/alert-dialog`) — title "Đổi workspace?", body "Đổi workspace sẽ bắt đầu chat mới. Lịch sử hội thoại hiện tại được lưu lại trong sidebar.", actions `[Huỷ]` `[Đổi workspace]`. Confirm → call `onSessionReset()` then `setScope(code)`. Cancel → close, no change. |
| Picked workspace === current | No-op, no dialog, just close popover. |

`ScopeChips` accepts two new props plumbed from `ChatShell`:

```ts
interface ScopeChipsProps {
  hasActiveSession?: boolean;       // messages.length > 0
  onSessionReset?: () => void;      // handleNewChat from ChatShell
}
```

`ChatShell.tsx:709` wires them as `<ScopeChips hasActiveSession={messages.length > 0} onSessionReset={handleNewChat} />`. `WorkspaceChip` owns the `AlertDialog` state internally.

## Files

### Touched (3)

| Path | Change | Est. LOC |
|---|---|---|
| `src/features/global-chat/shell/ScopeChipPopovers.tsx` | Add `WorkspaceChip` component with internal `AlertDialog` for confirm prompt (~85 LOC), update file-level comment | +90 |
| `src/features/global-chat/shell/ScopeChips.tsx` | Add `hasActiveSession` / `onSessionReset` props, render `<WorkspaceChip />` first, add cascade-bridge `useEffect` (~10 LOC) | +18 / -4 |
| `src/features/global-chat/shell/ChatShell.tsx` | Pass `hasActiveSession={messages.length > 0}` + `onSessionReset={handleNewChat}` to `<ScopeChips>` | +3 |
| `src/features/global-chat/shell/ScopeChips.test.tsx` (new) | 8 cases: cascade bridge clears game/ad/campaign on workspace change; chip renders label single/multi; pick same workspace = no-op; pick different + no session = silent; pick different + active session = dialog; confirm = onSessionReset+setScope; cancel = no change; popover shows CheckIcon for active | +120 |

**Total: ~230 LOC** (well under the 1500 mid-implement self-flag).

### Not touched

- `src/lib/types/agent-objects.ts` — `AgentScope.workspaceCode` stays (dead-write).
- `src/features/global-chat/lib/use-agent-scope.ts` — `setScope` patch API is reused by the cascade bridge; no logic changes.
- `src/features/v2-scope/use-v2-scope.tsx` — already has the `setScope` API we need.
- `src/features/global-chat/use-global-chat-messages.ts` — already reads `selectedWorkspaceCode` from V2.
- Schedule modal — out of scope.

## Component sketch

```tsx
// src/features/global-chat/shell/ScopeChipPopovers.tsx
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

      <AlertDialog open={pendingCode != null} onOpenChange={(o) => !o && setPendingCode(null)}>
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

```tsx
// src/features/global-chat/shell/ScopeChips.tsx
interface Props {
  hasActiveSession?: boolean;
  onSessionReset?: () => void;
}

export function ScopeChips({ hasActiveSession, onSessionReset }: Props) {
  const { selectedWorkspaceCode } = useV2Scope();
  const { setScope: setAgentScope } = useAgentScope();
  const prevWorkspaceRef = useRef(selectedWorkspaceCode);
  useEffect(() => {
    if (prevWorkspaceRef.current && prevWorkspaceRef.current !== selectedWorkspaceCode) {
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

```tsx
// src/features/global-chat/shell/ChatShell.tsx (line 709 area)
<ScopeChips
  hasActiveSession={messages.length > 0}
  onSessionReset={handleNewChat}
/>
```

## Test plan

Unit (Vitest + Testing Library):

1. `Chip renders the resolved label of selectedWorkspaceCode`.
2. `Popover lists all workspaceOptions with CheckIcon on the active one`.
3. `Picking the same workspace closes the popover without calling setScope or onSessionReset`.
4. `Picking a different workspace with no active session calls setScope directly (no dialog)`.
5. `Picking a different workspace with an active session opens the AlertDialog and does NOT call setScope yet`.
6. `AlertDialog confirm calls onSessionReset then setScope`.
7. `AlertDialog cancel leaves selectedWorkspaceCode unchanged`.
8. `Cascade bridge: when selectedWorkspaceCode changes, useAgentScope().setScope is called with { gameSlug: null, adAccountIds: [], campaignIds: [] }`.

Manual / regression:

- Cross-workspace JWT user, empty chat: chip switches silently, ad-account + game options refresh.
- Cross-workspace JWT user, mid-conversation: confirm dialog fires; confirm starts new chat + switches scope; cancel preserves both.
- Single-workspace user: chip shows the workspace label, popover shows 1 item highlighted, clicking it is a no-op.
- Cascade clear: after switching workspace, GameChip + AdAccountChip render as empty (dashed) state — no stale slug surviving.

## Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Adding a fourth chip breaks `flex flex-wrap` layout at narrow widths | Low | Existing `gap-1.5` + `flex-wrap` handles overflow; visually verify at 320px composer width |
| `workspaceOptions` from V2 returns empty in legacy path | Low | `filled={hasSelection}` falls back to dashed empty-state pill labelled "Workspace"; `CommandEmpty` covers empty list |
| Single-workspace user perceives the chip as "broken" because clicking does nothing | Low | `CheckIcon` on the active item communicates state; chip is informational by design |
| Cascade bridge fires on first mount and wipes legitimate restored state | Medium | `prevWorkspaceRef` initialised with current value + first-render guard (`prevWorkspaceRef.current && prev !== current`) ensures the effect only fires on a real change, not on mount |
| User cancels the confirm dialog after popover closed → chip label looks selected but `pendingCode` lingers | Low | `AlertDialog`'s `onOpenChange(false)` clears `pendingCode`; covered by test #7 |

## Out of scope (queue for Sprint+1 if needed)

- Persist `workspaceCode` into `ScheduleSpec.scope` snapshot.
- Drop the dead `agentScope.workspaceCode` field (clean-up only; defer).
- **First-mount cross-session stale state**: if user reloads `/chat` with `localStorage.agentScope.gameSlug` from a workspace they no longer have access to, `GameChip` renders the stale slug until manually cleared. Pre-existing condition (unchanged by this chip); the bridge fires only on in-session V2 workspace change. Reconcile-on-mount would fix it but widens diff into `use-agent-scope` + needs gameOptions lookup; defer.
