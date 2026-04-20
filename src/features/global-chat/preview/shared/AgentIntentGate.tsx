"use client";

import { TargetIcon, AlertTriangleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AgentIntent } from "../../global-chat-contract";

interface Props {
  intent: AgentIntent;
  totals: { campaigns: number; adsets: number; ads: number };
  onConfirm: () => void;
  onRebuild: () => void;
}

export function AgentIntentGate({ intent, totals, onConfirm, onRebuild }: Props) {
  return (
    <div className="p-4 space-y-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <TargetIcon className="h-4 w-4 text-primary" />
          <div className="text-xs font-semibold uppercase tracking-wider">Agent intent</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-muted-foreground uppercase">Summary</div>
          <p className="text-sm mt-1">{intent.summary}</p>
        </div>
        {intent.assumptions.length > 0 ? (
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase">Assumptions (agent tự suy ra)</div>
            <ul className="mt-1 text-sm space-y-1 pl-4">
              {intent.assumptions.map((a, i) => (
                <li key={i} className="list-disc">{a}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="text-xs text-muted-foreground">
          Structure: <span className="font-medium">{totals.campaigns} campaign · {totals.adsets} adsets · {totals.ads} ads</span>
        </div>
      </div>

      <div className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-2 flex items-start gap-2 text-xs">
        <AlertTriangleIcon className="h-3.5 w-3.5 mt-0.5 text-yellow-600 shrink-0" />
        <span>Khẳng định intent TRƯỚC khi tweak detail. Nếu 1 assumption sai, click &quot;Rebuild&quot; để agent re-parse.</span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" onClick={onRebuild}>Rebuild</Button>
        <Button onClick={onConfirm} className="flex-1">Confirm intent & open workspace</Button>
      </div>
    </div>
  );
}
