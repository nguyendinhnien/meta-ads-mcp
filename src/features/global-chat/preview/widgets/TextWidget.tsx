"use client";

import { RotateCcwIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  path: string;
  currentValue: string;
  agentValue: string;
  maxLength?: number;
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
}

export function TextWidget({ path, currentValue, agentValue, maxLength, error, onEdit, onReset }: Props) {
  const dirty = String(currentValue) !== String(agentValue);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <Input
          value={currentValue ?? ""}
          onChange={(e) => onEdit(path, currentValue, e.target.value)}
          maxLength={maxLength}
          className={cn("h-8 text-sm", error && "border-destructive")}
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
