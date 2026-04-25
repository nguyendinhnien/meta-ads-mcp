"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
  // onCancel accepted for sibling-widget shape parity but never wired:
  // PRD-09 §10.3 forbids silent default, so the memory clarification gate
  // has no Skip / abort path — operator must Accept or Override.
  onCancel?: () => void;
}

type SubmittedSummary = { action: "accept" | "override"; final_value: string };

export function MemoryClarificationWidget({ request, onConfirm }: Props) {
  const fieldLabel = request.field_label ?? request.field_key ?? "trường";
  const defaultValue = request.default_value ?? null;
  const defaultSource = request.default_source_ref ?? null;
  const hasDefault = defaultValue !== null && defaultValue !== "";

  const [overriding, setOverriding] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [submitted, setSubmitted] = useState<SubmittedSummary | null>(null);

  const submit = (action: SubmittedSummary["action"], finalValue: string) => {
    setSubmitted({ action, final_value: finalValue });
    onConfirm(`${fieldLabel}: ${finalValue}`, {
      kind: "memory",
      action,
      final_value: finalValue,
    });
  };

  if (submitted) {
    return (
      <div className="rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
        ✓ {fieldLabel}: {submitted.final_value}
      </div>
    );
  }

  if (hasDefault && !overriding) {
    return (
      <div className="space-y-3">
        <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
          <p className="text-xs text-muted-foreground">Dựa vào lần trước</p>
          <p className="mt-0.5 font-mono text-sm text-foreground">{defaultValue}</p>
          {defaultSource ? (
            <p className="mt-1 text-[10px] text-muted-foreground/70">ref: {defaultSource}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setOverriding(true)}
          >
            Chọn khác
          </Button>
          <Button
            type="button"
            onClick={() => submit("accept", defaultValue!)}
            className="min-w-[120px]"
          >
            Dùng mặc định
          </Button>
        </div>
      </div>
    );
  }

  const trimmed = inputValue.trim();
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs text-muted-foreground" htmlFor={`mc-${request.request_id}`}>
          {hasDefault ? "Nhập giá trị mới" : "Chưa có mặc định — nhập giá trị"}
        </label>
        <Input
          id={`mc-${request.request_id}`}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={fieldLabel}
          className="mt-1"
          autoFocus
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          disabled={trimmed.length === 0}
          onClick={() => submit("override", trimmed)}
          className="min-w-[120px]"
        >
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
