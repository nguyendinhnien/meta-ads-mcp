"use client";

import { ArrowLeftIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAgentInfo } from "../lib/use-agent-info";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

function normalizeEnv(env: string): string {
  if (env === "production") return "prod";
  if (env === "development") return "dev";
  return env;
}

function metaTextClass(env: string): string {
  return env === "production"
    ? "text-primary/80"
    : "text-muted-foreground/60";
}

// Mounted in the /chat sidebar header. Workspace/ad-account source of truth
// is now shared /v2 scope provider (cross-workspace aware).
export function ChatSidebarBranding() {
  const {
    selectedWorkspaceCode: workspaceCode,
    selectedAdAccountId: adAccountId,
  } = useV2Scope();

  const env = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
  const agentInfo = useAgentInfo();
  const agentVersion = agentInfo ? agentInfo.version.split("+")[0] : null;
  const toolsQuery =
    workspaceCode && adAccountId
      ? `?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`
      : "";
  const toolsHref = `/fb/campaigns${toolsQuery}`;

  return (
    <div className="flex items-start gap-1.5 px-2 py-1">
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <Link
            href={toolsHref}
            aria-label="Back to Tools"
            className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground shrink-0"
          >
            <ArrowLeftIcon className="size-4" />
          </Link>
        </TooltipTrigger>
        <TooltipContent>Back to Tools</TooltipContent>
      </Tooltip>
      <SparklesIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">
          UA Companion
        </span>
        {(agentVersion || env) && (
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <span
                data-testid="chat-context-meta"
                className={cn(
                  "font-mono text-[10px] tracking-tight truncate",
                  metaTextClass(env),
                )}
              >
                {agentVersion ? `v${agentVersion}` : ""}
                {agentVersion && env ? " · " : ""}
                {env ? normalizeEnv(env) : ""}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {agentVersion ? `Agent v2 · ${agentVersion}` : ""}
              {agentInfo?.build_time ? ` · build ${agentInfo.build_time}` : ""}
              {env ? ` · env: ${env}` : ""}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
