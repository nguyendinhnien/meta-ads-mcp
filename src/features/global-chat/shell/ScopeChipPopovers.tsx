"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Building2Icon,
  CheckIcon,
  GamepadIcon,
  HistoryIcon,
  MegaphoneIcon,
  PlusIcon,
  WalletIcon,
  XIcon,
} from "lucide-react";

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
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

import { useAgentScope } from "../lib/use-agent-scope";
import { selectScopeAdAccounts } from "../lib/scope-selectors";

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
interface WorkspaceChipProps {
  hasActiveSession?: boolean;
  onSessionReset?: () => void;
}

const AGENT_SCOPE_STORAGE_KEY = "globalChat.agentScope";

export function WorkspaceChip({ hasActiveSession, onSessionReset }: WorkspaceChipProps) {
  const { selectedWorkspaceCode, workspaceOptions, setScope, clearScope, resolveWorkspaceLabel } =
    useV2Scope();
  const [open, setOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    { kind: "switch"; code: string } | { kind: "clear" } | null
  >(null);

  const hasSelection = selectedWorkspaceCode.length > 0;
  const activeLabel = hasSelection ? resolveWorkspaceLabel(selectedWorkspaceCode) : "Workspace";
  const recentlyCachedWorkspaceCode = (() => {
    if (typeof window === "undefined") return selectedWorkspaceCode;
    try {
      const raw = window.localStorage.getItem(AGENT_SCOPE_STORAGE_KEY);
      if (!raw) return selectedWorkspaceCode;
      const parsed = JSON.parse(raw) as { workspaceCode?: unknown };
      if (typeof parsed.workspaceCode !== "string") return selectedWorkspaceCode;
      return parsed.workspaceCode;
    } catch {
      return selectedWorkspaceCode;
    }
  })();

  const handlePick = (code: string) => {
    setOpen(false);
    if (code === selectedWorkspaceCode) return;
    if (hasActiveSession && onSessionReset) {
      setPendingAction({ kind: "switch", code });
      return;
    }
    setScope(code);
  };

  const handleClear = () => {
    if (hasActiveSession && onSessionReset) {
      setPendingAction({ kind: "clear" });
      return;
    }
    clearScope();
  };

  const commit = () => {
    if (!pendingAction) return;
    onSessionReset?.();
    if (pendingAction.kind === "switch") {
      setScope(pendingAction.code);
    } else {
      clearScope();
    }
    setPendingAction(null);
  };

  const isClear = pendingAction?.kind === "clear";

  return (
    <>
      <ChipPopover
        open={open}
        onOpenChange={setOpen}
        filled={hasSelection}
        icon={<Building2Icon className="size-3.5" />}
        label={activeLabel}
        emptyLabel="Workspace"
        onClear={hasSelection ? handleClear : undefined}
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
                  {w.workspaceCode === recentlyCachedWorkspaceCode && (
                    <span
                      aria-label="Recently cached"
                      title="Recently cached"
                      className="mr-1 inline-flex items-center rounded border border-emerald-200 bg-emerald-50 p-0.5 text-emerald-700"
                    >
                      <HistoryIcon className="size-2.5" />
                    </span>
                  )}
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
        open={pendingAction != null}
        onOpenChange={(o) => {
          if (!o) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isClear ? "Xoá workspace?" : "Đổi workspace?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {isClear
                ? "Xoá workspace sẽ bắt đầu chat mới. Lịch sử hội thoại hiện tại được lưu lại trong sidebar."
                : "Đổi workspace sẽ bắt đầu chat mới. Lịch sử hội thoại hiện tại được lưu lại trong sidebar."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={commit}>
              {isClear ? "Xoá workspace" : "Đổi workspace"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function GameChip() {
  const { scope, setScope } = useAgentScope();
  const { keys } = useKeys();
  const { allGameOptions, hasCrossWorkspaceScope } = useV2Scope();
  const [open, setOpen] = useState(false);
  const displayNameByGameId = useMemo(() => {
    const out = new Map<string, string>();
    for (const game of keys.games ?? []) {
      const id = String(game?.appNameID ?? "").trim();
      const name = String(game?.appName ?? "").trim();
      if (!id || !name || out.has(id)) continue;
      out.set(id, name);
    }
    return out;
  }, [keys.games]);

  const games = useMemo(() => {
    const list = hasCrossWorkspaceScope
      ? allGameOptions.map((g) => ({
          slug: g.app_name,
          name: displayNameByGameId.get(String(g.game_id)) ?? g.app_name,
        }))
      : (keys.games ?? []).map((g) => ({ slug: g.appName, name: g.appName }));
    const seen = new Set<string>();
    return list.filter((g) => {
      if (!g.slug || seen.has(g.slug)) return false;
      seen.add(g.slug);
      return true;
    });
  }, [hasCrossWorkspaceScope, allGameOptions, displayNameByGameId, keys.games]);

  const gamesKey = games.map((g) => g.slug).join(",");

  useEffect(() => {
    if (games.length > 0) {
      const cached = localStorage.getItem("globalChat.lastSelectedGameSlug");
      const isCachedValid = cached ? games.some((g) => g.slug === cached) : false;
      const isCurrentValid = scope.gameSlug ? games.some((g) => g.slug === scope.gameSlug) : false;

      if (!isCurrentValid) {
        const nextSlug = isCachedValid && cached ? cached : games[0].slug;
        setScope({ gameSlug: nextSlug });
      }
    }
  }, [gamesKey, scope.gameSlug, setScope]);

  const activeGame = scope.gameSlug
    ? games.find((g) => g.slug === scope.gameSlug) ?? null
    : null;

  const handlePick = (slug: string) => {
    setScope({ gameSlug: slug });
    localStorage.setItem("globalChat.lastSelectedGameSlug", slug);
    setOpen(false);
  };

  return (
    <ChipPopover
      open={open}
      onOpenChange={setOpen}
      filled={scope.gameSlug != null}
      icon={<GamepadIcon className="size-3.5" />}
      label={activeGame?.name ?? scope.gameSlug ?? "Game"}
      emptyLabel="Game"
    >
      <Command>
        <CommandInput placeholder="Tìm game…" />
        <CommandList>
          <CommandEmpty>Không có game nào trong workspace này.</CommandEmpty>
          <CommandGroup>
            {games.map((game) => (
              <CommandItem
                key={game.slug}
                value={game.slug}
                onSelect={() => handlePick(game.slug)}
              >
                <span className="flex-1">{game.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </ChipPopover>
  );
}

export function AdAccountChip() {
  const { scope, setScope } = useAgentScope();
  const { keys } = useKeys();
  const {
    hasCrossWorkspaceScope,
    selectedWorkspaceCode,
    adAccountOptionsByWorkspace,
  } = useV2Scope();
  const [open, setOpen] = useState(false);
  const accounts = hasCrossWorkspaceScope
    ? (adAccountOptionsByWorkspace[selectedWorkspaceCode] ?? []).map((a) => ({
      id: a.adAccountId,
      name: a.label,
      type: "",
    }))
    : selectScopeAdAccounts(keys);
  const activeId = scope.adAccountIds[0] ?? null;
  const activeAccount = accounts.find((a) => a.id === activeId) ?? null;

  const handlePick = (id: string) => {
    setScope({ adAccountIds: id === activeId ? [] : [id] });
    setOpen(false);
  };

  return (
    <ChipPopover
      open={open}
      onOpenChange={setOpen}
      filled={activeAccount != null}
      icon={<WalletIcon className="size-3.5" />}
      label={activeAccount?.name ?? "Ad Account"}
      emptyLabel="Ad Account"
      onClear={activeAccount != null ? () => setScope({ adAccountIds: [] }) : undefined}
    >
      <Command>
        <CommandInput placeholder="Tìm ad account…" />
        <CommandList>
          <CommandEmpty>Không có ad account nào.</CommandEmpty>
          <CommandGroup>
            {accounts.map((a) => (
              <CommandItem key={a.id} value={`${a.name} ${a.id}`} onSelect={() => handlePick(a.id)}>
                <span className="flex-1">{a.name}</span>
                <span className="text-[11px] text-muted-foreground">{a.type}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </ChipPopover>
  );
}

export function CampaignChip() {
  const { scope, setScope } = useAgentScope();
  const [open, setOpen] = useState(false);
  const count = scope.campaignIds.length;

  return (
    <ChipPopover
      open={open}
      onOpenChange={setOpen}
      filled={count > 0}
      icon={<MegaphoneIcon className="size-3.5" />}
      label={count > 0 ? `Campaign · ${count}` : "Campaign"}
      emptyLabel="Campaign"
      onClear={count > 0 ? () => setScope({ campaignIds: [] }) : undefined}
    >
      <div className="space-y-2 p-3 text-xs">
        <p className="font-medium">Chọn campaign chưa khả dụng</p>
        <p className="text-muted-foreground leading-relaxed">
          BE endpoint đang chờ Sprint 8 (BE-03 trong Linear UA-platforms /
          NIE-37). Tạm thời gửi request không lọc theo campaign.
        </p>
      </div>
    </ChipPopover>
  );
}

interface ChipPopoverProps {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  filled: boolean;
  icon: React.ReactNode;
  label: string;
  emptyLabel: string;
  onClear?: () => void;
  children: React.ReactNode;
}

function ChipPopover({
  open,
  onOpenChange,
  filled,
  icon,
  label,
  emptyLabel,
  onClear,
  children,
}: ChipPopoverProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <div
        className={cn(
          "inline-flex items-center rounded-full transition-colors",
          filled
            ? "border border-primary/50 bg-primary/10 text-primary font-medium"
            : "border border-dashed border-muted-foreground/40 text-muted-foreground hover:border-primary hover:text-primary",
        )}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs"
            aria-label={filled ? `Edit ${emptyLabel}` : `Add ${emptyLabel}`}
          >
            {filled ? icon : <PlusIcon className="size-3.5" />}
            <span>{label}</span>
          </button>
        </PopoverTrigger>
        {filled && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-full p-1 hover:bg-primary/20"
            aria-label={`Clear ${emptyLabel}`}
          >
            <XIcon className="size-3" />
          </button>
        )}
      </div>
      <PopoverContent align="start" className="w-64 p-0">
        {children}
      </PopoverContent>
    </Popover>
  );
}
