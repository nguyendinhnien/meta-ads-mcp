"use client";

import { useEffect, useState } from "react";
import { SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  const numeric = Number(amount);
  const ready = Number.isFinite(numeric) && numeric > 0;

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = { kind: "number_suggest", amount: numeric };
    onConfirm(summaryLabel(value), value);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">$</span>
        <Input
          type="number"
          value={amount}
          onChange={(e) => {
            const v = e.target.value;
            setAmount(v === "" ? "" : Number(v));
          }}
          className="h-10 text-base"
        />
        <span className="text-sm text-muted-foreground shrink-0">/day</span>
      </div>

      {suggest !== null ? (
        <button
          type="button"
          onClick={() => setAmount(suggest)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs border border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 transition"
        >
          <SparklesIcon className="h-3 w-3" />
          <span>Use suggest <span className="font-semibold">${suggest}</span></span>
        </button>
      ) : null}

      <div className="flex justify-end">
        <Button disabled={!ready} onClick={handleConfirm} className="min-w-[120px]">
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
