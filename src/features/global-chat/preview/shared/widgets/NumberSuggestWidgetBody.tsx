"use client";

import { useEffect, useState } from "react";
import { SparklesIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { summaryLabel } from "./clarification-value";

interface BodyProps {
  request: ClarificationRequest | ClarificationSubQuestion;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}

export function NumberSuggestWidgetBody({ request, onChange }: BodyProps) {
  const suggest = typeof request.suggest_value === "number" ? request.suggest_value : null;
  const [amount, setAmount] = useState<number | "">(suggest ?? "");

  const requestIdKey =
    "request_id" in request ? request.request_id : request.question_id;

  useEffect(() => {
    setAmount(suggest ?? "");
  }, [requestIdKey, suggest]);

  const numeric = Number(amount);
  const ready = Number.isFinite(numeric) && numeric > 0;

  useEffect(() => {
    if (!ready) {
      onChange(null, "");
      return;
    }
    const value: ClarificationResponseValue = { kind: "number_suggest", amount: numeric };
    onChange(value, summaryLabel(value));
  }, [ready, numeric, onChange]);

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
    </div>
  );
}
