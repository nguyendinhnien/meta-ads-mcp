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
