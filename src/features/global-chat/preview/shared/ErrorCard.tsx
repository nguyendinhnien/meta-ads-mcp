"use client";

import { AlertTriangleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { V2_ERROR_MESSAGES } from "@/lib/agent/error-messages";
import type { ChatMessage } from "../../chat-types";

type ErrorMeta = NonNullable<ChatMessage["errorMeta"]>;

interface Props {
  errorMeta: ErrorMeta;
  onRetry?: () => void;
}

export function ErrorCard({ errorMeta, onRetry }: Props) {
  const { code, hint, retryable, rawMessage } = errorMeta;
  const mapped = code ? V2_ERROR_MESSAGES[code] : undefined;
  const message = mapped?.message ?? rawMessage ?? "Có lỗi không xác định.";
  const displayHint = hint ?? mapped?.hint;

  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 space-y-2">
      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-destructive">
        <AlertTriangleIcon className="h-4 w-4" />
        {code ?? "UNKNOWN_ERROR"}
      </div>
      <div className="text-sm">{message}</div>
      {displayHint ? (
        <div className="text-xs text-muted-foreground">▸ Nguyên nhân: {displayHint}</div>
      ) : null}
      {retryable && onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>Thử lại</Button>
      ) : null}
    </div>
  );
}
