"use client";

import { cn } from "@/lib/utils";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerWidget } from "./AssetPickerWidget";
import { BatchClarificationWidget } from "./BatchClarificationWidget";
import { ChoiceWidget } from "./ChoiceWidget";
import { MemoryClarificationWidget } from "./MemoryClarificationWidget";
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

  // Cancel only surfaces for non-critical prompts; widgets render it
  // inline before their own Confirm to keep one unified action row.
  const cancel = isCritical ? undefined : onCancel;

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
        <BatchClarificationWidget request={request} onConfirm={handleConfirm} onCancel={cancel} />
      ) : widget === "asset_picker" ? (
        <AssetPickerWidget request={request} onConfirm={handleConfirm} onCancel={cancel} />
      ) : widget === "number_suggest" ? (
        <NumberSuggestWidget request={request} onConfirm={handleConfirm} onCancel={cancel} />
      ) : widget === "memory" ? (
        <MemoryClarificationWidget request={request} onConfirm={handleConfirm} onCancel={cancel} />
      ) : (
        <ChoiceWidget request={request} onConfirm={handleConfirm} onCancel={cancel} />
      )}
    </div>
  );
}
