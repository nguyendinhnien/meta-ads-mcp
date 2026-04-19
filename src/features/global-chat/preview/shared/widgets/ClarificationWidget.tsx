"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerWidget } from "./AssetPickerWidget";
import { ChoiceWidget } from "./ChoiceWidget";
import { NumberSuggestWidget } from "./NumberSuggestWidget";

interface Props {
  request: ClarificationRequest;
  onSubmit: (requestId: string, label: string, value: ClarificationResponseValue) => void;
  onCancel: () => void;
}

export function ClarificationWidget({ request, onSubmit, onCancel }: Props) {
  const isCritical = request.severity === "critical";
  const widget = request.widget ?? "choice";

  const handleConfirm = (label: string, value: ClarificationResponseValue) => {
    onSubmit(request.request_id, label, value);
  };

  return (
    <div className={cn(
      "rounded-md border-2 p-3 space-y-3 bg-background",
      isCritical ? "border-destructive" : "border-yellow-500/60",
    )}>
      <div className="text-sm font-medium">🤔 {request.question}</div>

      {widget === "asset_picker" ? (
        <AssetPickerWidget request={request} onConfirm={handleConfirm} />
      ) : widget === "number_suggest" ? (
        <NumberSuggestWidget request={request} onConfirm={handleConfirm} />
      ) : (
        <ChoiceWidget request={request} onConfirm={handleConfirm} />
      )}

      {!isCritical ? (
        <div className="flex justify-end">
          <Button size="sm" variant="ghost" onClick={onCancel}>Bỏ qua</Button>
        </div>
      ) : null}
    </div>
  );
}
