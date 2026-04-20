"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { NumberSuggestWidgetBody } from "./NumberSuggestWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
  onCancel?: () => void;
}

export function NumberSuggestWidget({ request, onConfirm, onCancel }: Props) {
  const [pending, setPending] = useState<{ value: ClarificationResponseValue; label: string } | null>(null);

  const handleChange = useCallback(
    (value: ClarificationResponseValue | null, label: string) => {
      setPending(value ? { value, label } : null);
    },
    [],
  );

  return (
    <div className="space-y-3">
      <NumberSuggestWidgetBody request={request} onChange={handleChange} />
      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onCancel}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Bỏ qua
          </Button>
        ) : null}
        <Button
          disabled={!pending}
          onClick={() => pending && onConfirm(pending.label, pending.value)}
          className="min-w-[120px]"
        >
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
