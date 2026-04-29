"use client";

import { Switch } from "@/components/ui/switch";
import { useReasoningMode } from "../lib/use-reasoning-mode";

export function ReasoningToggle() {
  const { enabled, setMode } = useReasoningMode();
  return (
    <label className="flex items-center gap-1.5 shrink-0 cursor-pointer select-none" title="Toggle reasoning loop (v2) vs lite chat (v1)">
      <span className="text-muted-foreground font-mono text-[10px] uppercase tracking-wider">
        reasoning
      </span>
      <Switch
        checked={enabled}
        onCheckedChange={(checked) => setMode(checked ? "v2" : "v1")}
        aria-label="Toggle reasoning loop"
        data-testid="reasoning-mode-toggle"
      />
    </label>
  );
}
