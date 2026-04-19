"use client";

import { Badge } from "@/components/ui/badge";
import type { PreviewState } from "../../global-chat-contract";

interface Props {
  title: string;
  state: PreviewState;
  revision: number;
  previewId: string;
  parentPreviewId?: string | null;
  intentSlot?: React.ReactNode;
  errorSlot?: React.ReactNode;
  children: React.ReactNode;
}

const STATE_LABEL: Record<PreviewState, string> = {
  proposed: "proposed",
  editing: "editing…",
  validated: "validated",
  locked: "locked",
};

const STATE_TONE: Record<PreviewState, string> = {
  proposed: "",
  editing: "bg-yellow-500/20 text-yellow-700",
  validated: "bg-green-500/20 text-green-700",
  locked: "bg-muted text-muted-foreground",
};

export function ArtifactFrame({ title, state, revision, previewId, parentPreviewId, intentSlot, errorSlot, children }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="border-b px-3 py-2 space-y-2 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-xs font-semibold uppercase tracking-[0.15em]">{title}</div>
          <Badge variant="outline" className={STATE_TONE[state]}>{STATE_LABEL[state]}</Badge>
          <span className="text-[10px] text-muted-foreground">rev {revision}</span>
          <span className="text-[10px] font-mono text-muted-foreground">{previewId}</span>
          {parentPreviewId ? (
            <span className="text-[10px] text-muted-foreground">
              parent: <span className="font-mono">{parentPreviewId}</span>
            </span>
          ) : null}
        </div>
        {intentSlot}
        {errorSlot}
      </div>
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}
