"use client";

import { useState } from "react";

import { BotIcon, ChevronRightIcon, Loader2Icon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import type { SubAgent } from "./agent-chat-types";

interface SubAgentsProps {
  subAgents: SubAgent[];
}

function statusColor(status?: SubAgent["status"]) {
  if (status === "completed") return "text-emerald-600 dark:text-emerald-400";
  if (status === "failed" || status === "stopped") return "text-red-600 dark:text-red-400";
  return "text-amber-600 dark:text-amber-400";
}

export default function AgentChatSubAgents({ subAgents }: SubAgentsProps) {
  const [open, setOpen] = useState(false);

  if (subAgents.length === 0) return null;

  const allDone = subAgents.every((a) => a.status !== "running");
  const lastRunning = !allDone ? subAgents.findLast((a) => a.status === "running") : null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mb-1">
      <CollapsibleTrigger className="border-border bg-muted/50 text-muted-foreground hover:bg-muted flex w-full cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors">
        <ChevronRightIcon className={`h-3 w-3 shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
        <BotIcon className="h-3 w-3 shrink-0 text-blue-500" />
        {allDone ? (
          <span className="text-emerald-600 dark:text-emerald-400">
            {subAgents.length} sub-agent{subAgents.length !== 1 ? "s" : ""} completed
          </span>
        ) : (
          <>
            <Loader2Icon className="h-3 w-3 shrink-0 animate-spin text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400">
              Running {lastRunning?.description ?? "agent"}...
            </span>
          </>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-1 flex flex-col gap-1.5 pl-2">
          {subAgents.map((agent) => (
            <div key={agent.taskId} className="text-muted-foreground rounded px-2 py-1 text-[10px]">
              <div className="flex items-center gap-1.5">
                {agent.status === "running" ? (
                  <Loader2Icon className="h-2.5 w-2.5 shrink-0 animate-spin text-amber-500" />
                ) : (
                  <BotIcon className="h-2.5 w-2.5 shrink-0 text-blue-500" />
                )}
                <span className="font-medium">{agent.description ?? agent.taskId}</span>
                <span className={`ml-auto text-[9px] font-semibold uppercase ${statusColor(agent.status)}`}>
                  {agent.status ?? "running"}
                </span>
              </div>
              {agent.lastTool && (
                <p className="mt-0.5 ml-4">
                  Last tool: {agent.lastTool}
                  {agent.tokens != null && ` · ${agent.tokens} tokens`}
                </p>
              )}
              {agent.summary && <p className="mt-0.5 ml-4 italic">{agent.summary}</p>}
            </div>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
