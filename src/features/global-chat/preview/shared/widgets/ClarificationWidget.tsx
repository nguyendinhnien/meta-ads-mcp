"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerWidget } from "./AssetPickerWidget";
import { BatchClarificationWidget } from "./BatchClarificationWidget";
import { ChoiceWidget } from "./ChoiceWidget";
import { NumberSuggestWidget } from "./NumberSuggestWidget";

interface Props {
  request: ClarificationRequest;
  onSubmit: (requestId: string, label: string, value: ClarificationResponseValue) => void;
  onCancel: () => void;
}

export function ClarificationWidget({ request, onSubmit, onCancel }: Props) {
  const isCritical = request.severity === "critical";
  const isBatch = Array.isArray(request.questions) && request.questions.length > 0;
  const widget = request.widget ?? "choice";

  const handleConfirm = (label: string, value: ClarificationResponseValue) => {
    onSubmit(request.request_id, label, value);
  };

  return (
    <div
      className={cn(
        "rounded-lg border bg-background shadow-sm p-4 space-y-4",
        isCritical ? "border-primary/30" : "border-border/60",
      )}
    >
      <div className="text-base font-medium leading-relaxed">
        {request.question}
      </div>

      {isBatch ? (
        <BatchClarificationWidget request={request} onConfirm={handleConfirm} />
      ) : widget === "asset_picker" ? (
        <AssetPickerWidget request={request} onConfirm={handleConfirm} />
      ) : widget === "number_suggest" ? (
        <NumberSuggestWidget request={request} onConfirm={handleConfirm} />
      ) : (
        <ChoiceWidget request={request} onConfirm={handleConfirm} />
      )}

      {!isCritical ? (
        <div className="flex justify-end pt-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Bỏ qua
          </Button>
        </div>
      ) : null}
    </div>
  );
}
