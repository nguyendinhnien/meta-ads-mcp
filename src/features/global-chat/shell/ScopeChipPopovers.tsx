"use client";

import { useState } from "react";
import {
  GamepadIcon,
  MegaphoneIcon,
  PlusIcon,
  WalletIcon,
  XIcon,
} from "lucide-react";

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

import { useAgentScope } from "../lib/use-agent-scope";

/**
 * Refined-minimalism scope chips. Each scope dimension owns a tiny popover
 * trigger — empty state is a dashed-border "+" prompt; filled state is a
 * solid pill with an inline ✕ to clear. Click the body to edit (autocomplete
 * Command primitive). No drawer, no aggregated [Context] button — every
 * action is in-flow and reachable by keyboard.
 *
 * Workspace chip is intentionally absent: workspace context is taken from
 * the active keys-provider workspace (team-wide) and shipped on the body
 * automatically. Per follow-up UX feedback (2026-05-10): "logic context
 * không cần workspace do mình đã sử dụng team-wide / cross workspace".
 */
export function GameChip() {
  const { scope, setScope } = useAgentScope();
  const { keys } = useKeys();
  const [open, setOpen] = useState(false);

  // workspace.manageGames stores opaque numeric application_ids; we render
  // and persist app slugs (e.g. "cacheta_br") because the analytics tools
  // accept slug + slug remains stable for external integrations + the
  // BE prompt_builder already resolves via get_app_slug. Resolve via
  // keys.apps (the global app catalog loaded at login).
  const allowedAppIds = new Set(keys.workspace?.manageGames ?? []);
  const games = (keys.apps ?? []).filter((a) => allowedAppIds.has(a.applicationId));
  const activeApp = scope.gameSlug
    ? games.find((a) => a.appCode === scope.gameSlug) ?? null
    : null;

  const handlePick = (slug: string) => {
    setScope({ gameSlug: slug === scope.gameSlug ? null : slug });
    setOpen(false);
  };

  return (
    <ChipPopover
      open={open}
      onOpenChange={setOpen}
      filled={scope.gameSlug != null}
      icon={<GamepadIcon className="size-3.5" />}
      label={activeApp?.name ?? scope.gameSlug ?? "Game"}
      emptyLabel="Game"
      onClear={scope.gameSlug != null ? () => setScope({ gameSlug: null }) : undefined}
    >
      <Command>
        <CommandInput placeholder="Tìm game…" />
        <CommandList>
          <CommandEmpty>Không có game nào trong workspace này.</CommandEmpty>
          <CommandGroup>
            {games.map((app) => (
              <CommandItem
                key={app.appCode}
                value={`${app.name} ${app.appCode}`}
                onSelect={() => handlePick(app.appCode)}
              >
                <span className="flex-1">{app.name}</span>
                <span className="text-[11px] text-muted-foreground">{app.appCode}</span>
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
  const [open, setOpen] = useState(false);
  const accounts = keys.workspace?.manageAdAccounts ?? [];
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
            ? "border border-border bg-muted text-foreground"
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
            className="rounded-full p-1 hover:bg-foreground/10"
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
