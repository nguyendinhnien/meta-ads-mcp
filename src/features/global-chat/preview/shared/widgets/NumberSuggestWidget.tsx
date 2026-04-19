"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { summaryLabel } from "./clarification-value";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function NumberSuggestWidget({ request, onConfirm }: Props) {
  const suggest = typeof request.suggest_value === "number" ? request.suggest_value : null;
  const [amount, setAmount] = useState<number | "">(suggest ?? "");

  useEffect(() => {
    setAmount(suggest ?? "");
  }, [request.request_id, suggest]);

  const numeric = typeof amount === "number" ? amount : Number(amount);
  const ready = Number.isFinite(numeric) && numeric > 0;

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = { kind: "number_suggest", amount: numeric };
    onConfirm(summaryLabel(value, []), value);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm">$</span>
        <input
          type="number"
          value={amount}
          onChange={(e) => {
            const v = e.target.value;
            setAmount(v === "" ? "" : Number(v));
          }}
          className="w-full h-8 rounded-md border px-2 text-sm"
        />
        <span className="text-sm text-muted-foreground">/day</span>
      </div>
      {suggest !== null ? (
        <div>
          <button
            type="button"
            onClick={() => setAmount(suggest)}
            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs border bg-background hover:bg-muted"
          >
            Use suggest (${suggest})
          </button>
        </div>
      ) : null}
      <div className="flex justify-end">
        <Button size="sm" disabled={!ready} onClick={handleConfirm}>
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
