"use client";

import { XIcon, FolderIcon, GamepadIcon, WalletIcon, MegaphoneIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useAgentScope } from "../lib/use-agent-scope";

interface Props {
  onEdit: () => void;
}

export function ScopeChips({ onEdit }: Props) {
  const { scope, setScope } = useAgentScope();
  const { keys } = useKeys();

  const workspace = keys.workspace?.workspaceCode === scope.workspaceCode ? keys.workspace : null;
  const adAccountLabel = workspace?.manageAdAccounts.find((a) => a.id === scope.adAccountIds[0])?.name ?? null;

  if (!scope.workspaceCode) {
    return (
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-muted-foreground/40 px-2.5 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary"
      >
        <FolderIcon className="size-3.5" />
        Chọn workspace để bắt đầu
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Chip
        icon={<FolderIcon className="size-3.5" />}
        label={`Workspace: ${workspace?.name ?? scope.workspaceCode}`}
        onClick={onEdit}
        onRemove={() => setScope({ workspaceCode: null })}
      />
      {scope.gameId && (
        <Chip
          icon={<GamepadIcon className="size-3.5" />}
          label={`Game: ${scope.gameId}`}
          onClick={onEdit}
          onRemove={() => setScope({ gameId: null })}
        />
      )}
      {adAccountLabel && (
        <Chip
          icon={<WalletIcon className="size-3.5" />}
          label={`Ad Account: ${adAccountLabel}`}
          onClick={onEdit}
          onRemove={() => setScope({ adAccountIds: [] })}
        />
      )}
      {scope.campaignIds.length > 0 && (
        <Chip
          icon={<MegaphoneIcon className="size-3.5" />}
          label={`Campaign: ${scope.campaignIds.length} đã chọn`}
          onClick={onEdit}
          onRemove={() => setScope({ campaignIds: [] })}
        />
      )}
    </div>
  );
}

function Chip(props: { icon: React.ReactNode; label: string; onClick: () => void; onRemove: () => void }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
        "border border-border bg-muted text-foreground",
      )}
    >
      <button type="button" onClick={props.onClick} className="inline-flex items-center gap-1.5">
        {props.icon}
        <span>{props.label}</span>
      </button>
      <button
        type="button"
        onClick={props.onRemove}
        className="rounded-full p-0.5 hover:bg-foreground/10"
        aria-label={`Bỏ ${props.label}`}
      >
        <XIcon className="size-3" />
      </button>
    </div>
  );
}
