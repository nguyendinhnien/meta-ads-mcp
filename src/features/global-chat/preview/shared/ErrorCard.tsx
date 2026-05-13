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

// Codes that are inherently non-retryable — clicking "Thử lại" never recovers
// without an external state change (re-login, contract bump, etc.). Anything
// not in this list defaults to retryable when BE omits the flag so the user
// always has an escape hatch instead of a dead-end error.
const NON_RETRYABLE_CODES = new Set<string>([
  "UNKNOWN_AGENT",
  "tenant_mismatch",
  "contract_version_mismatch",
  "invalid_page_context",
  "invalid_draft_context",
  "objective_change",
  "validation_failed",
  "structural_change",
  "audience_change",
  "creative_change",
  "manual_confirm_required",
  "cross_account_copy",
  "workspace_permission_denied",
  "auth_error",
]);

export function ErrorCard({ errorMeta, onRetry }: Props) {
  const { code, hint, rawMessage, message: explicitMessage } = errorMeta;
  const mapped = code ? V2_ERROR_MESSAGES[code] : undefined;
  const message = explicitMessage ?? mapped?.message ?? rawMessage ?? "Có lỗi không xác định.";
  const displayHint = hint ?? mapped?.hint;
  // Trust BE's explicit `retryable=true`; default to retryable when omitted
  // unless the code is on the deny-list. Without this, BE forgetting to set
  // the flag stranded users on errors that were actually retryable.
  const isRetryable = errorMeta.retryable === true
    || (errorMeta.retryable === undefined && (!code || !NON_RETRYABLE_CODES.has(code)));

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
      {isRetryable && onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {code === "user_abort" ? "Tiếp tục" : "Thử lại"}
        </Button>
      ) : null}
    </div>
  );
}
