"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCwIcon } from "lucide-react";

interface Props {
  previewId: string;
  ttlSeconds?: number;
  fingerprint?: string;
  sourceTurnIndex?: number;
  createdAtMs?: number;
  onRebuild?: () => void;
  onCopyTraceId?: () => void;
  onViewJson?: () => void;
}

const DEFAULT_TTL_SECONDS = 1800;

export function PreviewAuditFooter({
  previewId,
  ttlSeconds = DEFAULT_TTL_SECONDS,
  fingerprint,
  sourceTurnIndex,
  createdAtMs,
  onRebuild,
  onCopyTraceId,
  onViewJson,
}: Props) {
  const [remaining, setRemaining] = useState(ttlSeconds);

  useEffect(() => {
    setRemaining(ttlSeconds);
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const next = Math.max(0, ttlSeconds - elapsed);
      setRemaining(next);
      if (next === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [ttlSeconds, previewId]);

  const expired = remaining === 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const createdLabel = createdAtMs ? new Date(createdAtMs).toLocaleTimeString() : "—";

  return (
    <footer className="border-t pt-3 mt-3 space-y-2 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Preview ID: <code className="font-mono">{previewId}</code></span>
        <span>|</span>
        <span>Created: {createdLabel}</span>
        <span>|</span>
        <span className={expired ? "text-destructive font-semibold" : ""}>
          TTL: {expired ? "EXPIRED" : `${minutes}m ${seconds.toString().padStart(2, "0")}s`}
        </span>
      </div>

      {(fingerprint || sourceTurnIndex !== undefined) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {fingerprint ? (
            <span>Fingerprint: <code className="font-mono">{fingerprint.slice(0, 16)}…</code></span>
          ) : null}
          {fingerprint && sourceTurnIndex !== undefined ? <span>|</span> : null}
          {sourceTurnIndex !== undefined ? <span>Source turn: msg #{sourceTurnIndex}</span> : null}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {onViewJson ? (
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onViewJson}>
            View full payload JSON
          </Button>
        ) : null}
        {onCopyTraceId ? (
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onCopyTraceId}>
            Copy trace ID
          </Button>
        ) : null}
        {expired && onRebuild ? (
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={onRebuild}>
            <RefreshCwIcon className="h-3 w-3 mr-1" />
            Rebuild
          </Button>
        ) : null}
      </div>
    </footer>
  );
}
