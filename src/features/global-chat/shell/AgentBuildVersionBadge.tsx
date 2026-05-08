"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAgentInfo } from "../lib/use-agent-info";

function formatBuildTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const min = String(d.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

export function AgentBuildVersionBadge() {
  const info = useAgentInfo();
  if (!info) return null;

  const version = info.version.split("+")[0];
  const isProduction = info.env === "production";
  const tooltipText = `Build: ${info.build_time ? formatBuildTime(info.build_time) : "—"} · env: ${info.env || "?"}`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "rounded-full border font-mono px-2 py-0.5 text-[10px] tracking-wider shrink-0",
            isProduction
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-muted-foreground/30 bg-muted text-muted-foreground",
          )}
          aria-label={tooltipText}
          data-testid="agent-build-version-badge"
        >
          Agent v2 · {version}
        </span>
      </TooltipTrigger>
      <TooltipContent>{tooltipText}</TooltipContent>
    </Tooltip>
  );
}
