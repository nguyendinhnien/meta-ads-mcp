"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircleIcon } from "lucide-react";
import type { ClarificationRequest } from "@/features/global-chat/global-chat-contract";

interface Props {
  request: ClarificationRequest | null;
  onSubmit: (requestId: string, choiceId: string, choiceLabel: string) => void;
}

export function PreviewClarificationModal({ request, onSubmit }: Props) {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    if (!request) {
      setChoice(null);
      return;
    }
    const defaultChoice = request.options.find((o) => o.default)?.id ?? null;
    setChoice(defaultChoice);
  }, [request]);

  if (!request) return null;

  const selected = request.options.find((o) => o.id === choice);

  return (
    <Dialog
      open={true}
      onOpenChange={() => {
        // Block close attempts — force choice.
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircleIcon className={`h-4 w-4 ${request.severity === "critical" ? "text-destructive" : "text-yellow-600"}`} />
            Agent cần anh quyết
          </DialogTitle>
          <DialogDescription>{request.question}</DialogDescription>
        </DialogHeader>

        <RadioGroup value={choice ?? ""} onValueChange={setChoice}>
          {request.options.map((opt) => (
            <div key={opt.id} className="flex items-center space-x-2">
              <RadioGroupItem value={opt.id} id={opt.id} />
              <Label htmlFor={opt.id} className="cursor-pointer">
                {opt.label}
                {opt.default ? <span className="ml-2 text-xs text-muted-foreground">(gợi ý)</span> : null}
              </Label>
            </div>
          ))}
        </RadioGroup>

        <div className="flex justify-end">
          <Button
            disabled={!selected}
            onClick={() => {
              if (selected) onSubmit(request.request_id, selected.id, selected.label);
            }}
          >
            Gửi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
