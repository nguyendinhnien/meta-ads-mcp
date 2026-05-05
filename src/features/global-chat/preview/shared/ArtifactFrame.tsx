"use client";

import { InfoIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { PreviewState } from "../../global-chat-contract";

interface Props {
  title: string;
  state: PreviewState;
  revision: number;
  previewId: string;
  parentPreviewId?: string | null;
  instruction?: React.ReactNode;
  intentSlot?: React.ReactNode;
  errorSlot?: React.ReactNode;
  children: React.ReactNode;
}

// A2 scope: artifact is effectively read-only until A3 ships the validate
// round-trip. "editing…" used to fire the moment the user touched a widget
// but there are no widgets yet — relabel so the badge doesn't mislead.
const STATE_LABEL: Record<PreviewState, string> = {
  proposed: "ready to review",
  editing: "draft",
  validated: "validated",
  locked: "locked",
};

const STATE_TONE: Record<PreviewState, string> = {
  proposed: "",
  editing: "bg-yellow-500/20 text-yellow-700",
  validated: "bg-green-500/20 text-green-700",
  locked: "bg-muted text-muted-foreground",
};

export function ArtifactFrame({ title, state, revision, previewId, parentPreviewId, instruction, intentSlot, errorSlot, children }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="border-b px-3 py-1.5 space-y-1 shrink-0">
        <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap">
          <div className="text-[11px] font-semibold uppercase tracking-[0.15em]">{title}</div>
          <Badge variant="outline" className={STATE_TONE[state]}>{STATE_LABEL[state]}</Badge>
          <span className="text-[10px] text-muted-foreground">rev {revision}</span>
          <Popover>
            <PopoverTrigger
              aria-label="Show preview ids"
              className="ml-auto flex h-5 w-5 items-center justify-center rounded text-muted-foreground/60 transition hover:bg-muted hover:text-foreground"
            >
              <InfoIcon className="h-3 w-3" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 space-y-2 p-3 text-[11px]">
              <div className="space-y-0.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Preview id
                </div>
                <div className="break-all font-mono text-foreground">{previewId}</div>
              </div>
              {parentPreviewId ? (
                <div className="space-y-0.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Parent
                  </div>
                  <div className="break-all font-mono text-foreground">{parentPreviewId}</div>
                </div>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
        {instruction ? (
          <div className="border-l-2 border-primary/40 pl-2 text-[11px] text-muted-foreground">
            {instruction}
          </div>
        ) : null}
        {intentSlot}
        {errorSlot}
      </div>
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}
