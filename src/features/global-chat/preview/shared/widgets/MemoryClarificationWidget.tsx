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
  onCancel?: () => void;
}

type SubmittedSummary = { action: "accept" | "override" | "skip"; final_value: string | null };

export function MemoryClarificationWidget({ request, onConfirm, onCancel }: Props) {
  const fieldLabel = request.field_label ?? request.field_key ?? "trường";
  const defaultValue = request.default_value ?? null;
  const defaultSource = request.default_source_ref ?? null;
  const hasDefault = defaultValue !== null && defaultValue !== "";

  const [overriding, setOverriding] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [submitted, setSubmitted] = useState<SubmittedSummary | null>(null);

  const submit = (action: SubmittedSummary["action"], finalValue: string | null) => {
    const summary: SubmittedSummary = { action, final_value: finalValue };
    setSubmitted(summary);
    const label =
      action === "skip"
        ? `${fieldLabel}: bỏ qua`
        : `${fieldLabel}: ${finalValue ?? ""}`;
    onConfirm(label, { kind: "memory", action, final_value: finalValue });
  };

  if (submitted) {
    const summaryText =
      submitted.action === "skip"
        ? `${fieldLabel}: bỏ qua`
        : `${fieldLabel}: ${submitted.final_value ?? ""}`;
    return (
      <div className="rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
        ✓ {summaryText}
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
          {onCancel ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => submit("skip", null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Bỏ qua
            </Button>
          ) : null}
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
            onClick={() => submit("accept", defaultValue)}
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
        {onCancel ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => submit("skip", null)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Bỏ qua
          </Button>
        ) : null}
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
