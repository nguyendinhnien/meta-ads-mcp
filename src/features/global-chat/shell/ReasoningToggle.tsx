"use client";

import { Switch } from "@/components/ui/switch";
import { useReasoningMode } from "../lib/use-reasoning-mode";

export function ReasoningToggle() {
  const { mode, setMode } = useReasoningMode();
  return (
    <label
      className="flex items-center shrink-0 cursor-pointer select-none"
      title="Switch agent-api endpoint: v1 (legacy) vs v2 (reasoning loop)"
    >
      <Switch
        checked={mode === "v2"}
        onCheckedChange={(checked) => setMode(checked ? "v2" : "v1")}
        aria-label="Switch agent-api version"
        data-testid="reasoning-mode-toggle"
      />
    </label>
  );
}
