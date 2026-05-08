"use client";

import { useEffect, useState } from "react";
import { ArrowLeftIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { WorkspaceConfig } from "@/lib/types";
import { useAgentInfo } from "../lib/use-agent-info";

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

const CHIP_CLASS =
  "rounded-full border px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider shrink-0";

// Mounted in the /chat sidebar header. Two responsibilities:
// 1. Bootstrap workspace state from URL into keys (fetch list, sync active workspace).
//    /chat may be the first page after login, so downstream components need
//    keys.workspace populated even if no human-facing UI triggers it here.
// 2. Render the "UA Companion" branding row.
//
// Workspace/ad-account switching is intentionally hidden inside /chat — users
// pick those on /fb (or other tool pages) before opening the chat.
export function ChatSidebarBranding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaceCode = searchParams.get("workspaceCode") ?? "";
  const { setKeys } = useKeys();
  const { getListWorkspaces } = useApiWorkspace();

  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (!inited) setInited(true);
  }, [inited]);

  useEffect(() => {
    if (!inited) return;
    const fetchList = async () => {
      const responseData = await getListWorkspaces({ position: "team", limit: 9999 });
      const list: WorkspaceConfig[] = responseData?.workspaces
        ? responseData.workspaces.filter((w: WorkspaceConfig) => w.isActive)
        : [];
      list.sort((a, b) => (a.name === b.name ? 0 : a.name < b.name ? -1 : 1));

      if (workspaceCode === "") {
        const ws = list[0];
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
          const url = new URL(window.location.href);
          url.searchParams.set("workspaceCode", ws.workspaceCode);
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      } else {
        const ws = list.find((w) => w.workspaceCode === workspaceCode);
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      }
    };
    const id = setTimeout(fetchList, 1000);
    return () => clearTimeout(id);
  }, [inited, workspaceCode]);

  const env = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
  const agentInfo = useAgentInfo();
  const agentVersion = agentInfo ? agentInfo.version.split("+")[0] : null;
  const adAccountId = searchParams.get("adAccountId") ?? "";
  const toolsHref = `/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`;

  return (
    <div className="flex items-center gap-1.5 px-2 py-2">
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
      <SparklesIcon className="h-4 w-4 text-primary shrink-0" />
      <span className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        UA Companion
      </span>
      <div className="ml-auto flex items-center gap-1">
        {agentVersion && (
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <span className={cn(CHIP_CLASS, "border-muted-foreground/30 bg-muted text-muted-foreground")}>
                v{agentVersion}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Agent v2 · {agentVersion}
              {agentInfo?.build_time ? ` · build ${agentInfo.build_time}` : ""}
            </TooltipContent>
          </Tooltip>
        )}
        {env && (
          <span
            data-testid="chat-context-env-chip"
            className={cn(CHIP_CLASS, envChipClass(env))}
            title={env}
          >
            {normalizeEnv(env)}
          </span>
        )}
      </div>
    </div>
  );
}
