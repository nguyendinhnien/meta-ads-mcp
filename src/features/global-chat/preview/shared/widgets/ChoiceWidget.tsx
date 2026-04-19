"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { ChoiceWidgetBody } from "./ChoiceWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function ChoiceWidget({ request, onConfirm }: Props) {
  const [pending, setPending] = useState<{ value: ClarificationResponseValue; label: string } | null>(null);

  return (
    <div className="space-y-3">
      <ChoiceWidgetBody
        request={request}
        onChange={(value, label) => setPending(value ? { value, label } : null)}
      />
      <div className="flex justify-end">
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
