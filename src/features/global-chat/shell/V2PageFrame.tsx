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
  contentRef?: React.Ref<HTMLDivElement>;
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
  contentRef,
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
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
        {toolbar && <div className="border-t border-border/50 py-2">{toolbar}</div>}
      </header>
      <main
        ref={contentRef}
        className={cn("min-h-0 flex-1 overflow-auto px-6 py-5", contentClassName)}
      >
        {children}
      </main>
    </div>
  );
}
