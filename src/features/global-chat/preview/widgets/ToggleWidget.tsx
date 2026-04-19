"use client";

import { RotateCcwIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

interface Props {
  path: string;
  currentValue: string;
  agentValue: string;
  labels: { on: string; off: string };
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
}

export function ToggleWidget({ path, currentValue, agentValue, labels, error, onEdit, onReset }: Props) {
  const checked = currentValue === labels.on;
  const dirty = currentValue !== agentValue;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <Switch
          checked={checked}
          onCheckedChange={(c) => onEdit(path, currentValue, c ? labels.on : labels.off)}
        />
        <span className="text-sm font-medium">{currentValue}</span>
        {dirty ? (
          <div data-testid="dirty-dot" className="h-2 w-2 rounded-full bg-yellow-500 shrink-0" />
        ) : null}
        {dirty ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Reset field"
            onClick={() => onReset(path)}
            className="h-6 w-6 shrink-0"
          >
            <RotateCcwIcon className="h-3 w-3" />
          </Button>
        ) : null}
      </div>
      {error ? <div className="text-xs text-destructive">{error}</div> : null}
    </div>
  );
}
