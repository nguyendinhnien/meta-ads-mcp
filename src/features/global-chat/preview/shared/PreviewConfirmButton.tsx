"use client";

import { Button } from "@/components/ui/button";
import { CheckIcon, LoaderIcon, AlertTriangleIcon, XCircleIcon } from "lucide-react";
import type { PreviewState } from "../../global-chat-contract";

export type PreviewConfirmState =
  | "validating"
  | "ready"
  | "confirming"
  | "published"
  | "failed"
  | "blocked"
  | "expired";

interface Props {
  state: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
}

export function PreviewConfirmButton({
  state,
  queueGroupId,
  approvalState,
  errorMessage,
  onConfirm,
  onRetry,
}: Props) {
  const approvalLabel = approvalState === "auto"
    ? "auto-approved"
    : approvalState === "approved"
      ? "approved"
      : approvalState === "rejected"
        ? "rejected"
        : "pending approval";
  switch (state) {
    case "validating":
      return (
        <Button disabled className="w-full">
          <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
          Validating…
        </Button>
      );
    case "ready":
      return (
        <Button onClick={onConfirm} className="w-full bg-primary">
          <CheckIcon className="h-4 w-4 mr-2" />
          Confirm & Publish
        </Button>
      );
    case "confirming":
      return (
        <Button disabled className="w-full">
          <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
          Confirming…
        </Button>
      );
    case "published":
      return (
        <div className="rounded-md border border-green-500/50 bg-green-500/10 p-3 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <CheckIcon className="h-4 w-4 text-green-600" />
            Published
          </div>
          {queueGroupId ? (
            <div className="mt-1 text-xs text-muted-foreground">
              Queue group <code className="font-mono">#{queueGroupId}</code> ({approvalLabel})
            </div>
          ) : null}
        </div>
      );
    case "failed":
      return (
        <div className="space-y-2">
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-destructive">
              <AlertTriangleIcon className="h-4 w-4" />
              Publish failed
            </div>
            {errorMessage ? (
              <div className="mt-1 text-xs text-muted-foreground">{errorMessage}</div>
            ) : null}
          </div>
          {onRetry ? (
            <Button variant="outline" onClick={onRetry} className="w-full">
              Retry
            </Button>
          ) : null}
        </div>
      );
    case "blocked":
      return (
        <Button disabled variant="destructive" className="w-full">
          Resolve blockers to publish
        </Button>
      );
    case "expired":
      return (
        <Button disabled variant="secondary" className="w-full">
          Preview expired — rebuild required
        </Button>
      );
  }
}

export function statefromPreviewState(previewState: PreviewState): PreviewConfirmState {
  if (previewState === "locked") return "published";
  if (previewState === "editing") return "validating";
  if (previewState === "proposed") return "ready";
  return "ready";
}
