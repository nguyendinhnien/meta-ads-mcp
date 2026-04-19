"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCwIcon } from "lucide-react";

interface Props {
  previewId: string;
  ttlSeconds?: number;
  fingerprint?: string;
  sourceTurnIndex?: number;
  revision?: number;
  parentPreviewId?: string | null;
  onRebuild?: () => void;
}

const DEFAULT_TTL_SECONDS = 1800;

export function PreviewAuditFooter({
  previewId,
  ttlSeconds = DEFAULT_TTL_SECONDS,
  fingerprint,
  sourceTurnIndex,
  revision,
  parentPreviewId,
  onRebuild,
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
  const ttlLabel = expired ? "EXPIRED" : `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
  const shortId = previewId.length > 16 ? `${previewId.slice(0, 16)}…` : previewId;
  const shortFp = fingerprint ? (fingerprint.length > 8 ? `${fingerprint.slice(0, 8)}…` : fingerprint) : null;
  const shortParent = parentPreviewId && parentPreviewId.length > 16
    ? `${parentPreviewId.slice(0, 16)}…`
    : parentPreviewId;

  return (
    <footer className="mt-3 flex flex-wrap items-center gap-2 border-t pt-2 text-[10px] text-muted-foreground">
      <span className="font-mono" title={previewId}>{shortId}</span>
      <span>·</span>
      <span className={expired ? "text-destructive font-semibold" : ""}>TTL {ttlLabel}</span>
      {shortFp ? (
        <>
          <span>·</span>
          <span className="font-mono" title={fingerprint}>fp {shortFp}</span>
        </>
      ) : null}
      {typeof revision === "number" ? (
        <>
          <span>·</span>
          <span>rev {revision}</span>
        </>
      ) : null}
      {shortParent ? (
        <>
          <span>·</span>
          <span className="font-mono" title={parentPreviewId ?? undefined}>parent {shortParent}</span>
        </>
      ) : null}
      {sourceTurnIndex !== undefined ? (
        <>
          <span>·</span>
          <span>src msg #{sourceTurnIndex}</span>
        </>
      ) : null}
      {expired && onRebuild ? (
        <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-[10px]" onClick={onRebuild}>
          <RefreshCwIcon className="mr-1 h-3 w-3" />
          Rebuild
        </Button>
      ) : null}
    </footer>
  );
}
