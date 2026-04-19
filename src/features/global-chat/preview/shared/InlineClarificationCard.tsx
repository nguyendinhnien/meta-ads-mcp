"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ClarificationRequest } from "../../global-chat-contract";

const CHIPS_THRESHOLD = 6;

interface Props {
  request: ClarificationRequest;
  onSubmit: (requestId: string, choiceId: string, choiceLabel: string) => void;
  onCancel: () => void;
}

export function InlineClarificationCard({ request, onSubmit, onCancel }: Props) {
  const [choiceId, setChoiceId] = useState<string | null>(null);

  useEffect(() => {
    setChoiceId((request.options ?? []).find((o) => o.default)?.id ?? null);
  }, [request.request_id, request.options]);

  const selected = (request.options ?? []).find((o) => o.id === choiceId);
  const isCritical = request.severity === "critical";
  const useDropdown = (request.options ?? []).length > CHIPS_THRESHOLD;

  const handleSubmit = () => {
    if (!selected) return;
    onSubmit(request.request_id, selected.id, selected.label);
  };

  return (
    <div className={cn(
      "rounded-md border-2 p-3 space-y-3 bg-background",
      isCritical ? "border-destructive" : "border-yellow-500/60",
    )}>
      <div className="text-sm font-medium">🤔 {request.question}</div>

      {useDropdown ? (
        <Select value={choiceId ?? ""} onValueChange={setChoiceId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Chọn..." />
          </SelectTrigger>
          <SelectContent>
            {(request.options ?? []).map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(request.options ?? []).map((opt) => {
            const active = opt.id === choiceId;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setChoiceId(opt.id)}
                className={cn(
                  "px-3 py-1 rounded-full text-sm border",
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button size="sm" disabled={!selected} onClick={handleSubmit}>Xác nhận</Button>
        {!isCritical ? (
          <Button size="sm" variant="ghost" onClick={onCancel}>Bỏ qua</Button>
        ) : null}
      </div>
    </div>
  );
}
