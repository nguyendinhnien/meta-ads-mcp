"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckIcon, CopyIcon, RefreshCwIcon, SendIcon, Trash2Icon } from "lucide-react";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";

interface Props {
  confirmState: PreviewConfirmState;
  onCopy: () => void;
  onRebuild: () => void;
  onPublishClick: () => void;
  onDiscard: () => void;
}

export function PreviewActionBar({ confirmState, onCopy, onRebuild, onPublishClick, onDiscard }: Props) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const isValidating = confirmState === "validating" || confirmState === "confirming";
  const isPublished = confirmState === "published";
  const publishDisabled = isValidating || isPublished || confirmState === "blocked" || confirmState === "expired";

  if (confirmingDiscard) {
    return (
      <div className="flex items-center gap-2 p-2 border rounded-md bg-destructive/5">
        <span className="flex-1 text-sm">Discard preview?</span>
        <Button size="sm" variant="destructive" onClick={() => { setConfirmingDiscard(false); onDiscard(); }}>
          Xác nhận
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirmingDiscard(false)}>Hủy</Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        size="lg"
        onClick={onPublishClick}
        disabled={publishDisabled}
        className="w-full gap-2"
      >
        {isPublished ? (
          <>
            <CheckIcon className="h-4 w-4" />
            Published
          </>
        ) : (
          <>
            <SendIcon className="h-4 w-4" />
            Publish campaign
          </>
        )}
      </Button>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" onClick={onRebuild} disabled={isValidating} className="flex-1">
          <RefreshCwIcon className="h-3.5 w-3.5 mr-1" />Rebuild
        </Button>
        <Button size="sm" variant="ghost" onClick={onCopy} disabled={isValidating} className="flex-1">
          <CopyIcon className="h-3.5 w-3.5 mr-1" />Copy
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setConfirmingDiscard(true)}
          disabled={isValidating || isPublished}
          className="flex-1 text-muted-foreground hover:text-destructive"
        >
          <Trash2Icon className="h-3.5 w-3.5 mr-1" />Discard
        </Button>
      </div>
    </div>
  );
}
