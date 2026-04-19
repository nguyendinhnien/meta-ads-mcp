"use client";

import { RotateCcwIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  path: string;
  currentValue: number;
  agentValue: number;
  min?: number;
  max?: number;
  step?: number;
  currencyLabel?: string;
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
}

export function NumberWidget({ path, currentValue, agentValue, min, max, step, currencyLabel, error, onEdit, onReset }: Props) {
  const dirty = currentValue !== agentValue;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        {currencyLabel ? (
          <span className="text-xs text-muted-foreground">{currencyLabel}</span>
        ) : null}
        <Input
          type="number"
          value={Number.isFinite(currentValue) ? currentValue : ""}
          min={min}
          max={max}
          step={step ?? 1}
          onChange={(e) => onEdit(path, currentValue, Number(e.target.value))}
          className={cn("h-8 text-sm w-32", error && "border-destructive")}
        />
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
      {dirty ? (
        <div className="text-[10px] text-muted-foreground">
          Agent suggested: <span className="font-mono">{agentValue}</span>
        </div>
      ) : null}
      {error ? <div className="text-xs text-destructive">{error}</div> : null}
    </div>
  );
}
