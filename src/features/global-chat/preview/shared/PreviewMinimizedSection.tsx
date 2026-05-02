"use client";

import type { ReactNode } from "react";
import { ChevronRightIcon } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface Props {
  label: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function PreviewMinimizedSection({ label, badge, defaultOpen = false, children }: Props) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="rounded-md border bg-background/50">
      <CollapsibleTrigger className="group flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground data-[state=open]:text-foreground">
        <span className="flex items-center gap-2">
          <span>{label}</span>
          {badge ? (
            <span className="rounded-sm bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-amber-700">
              {badge}
            </span>
          ) : null}
        </span>
        <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t p-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
