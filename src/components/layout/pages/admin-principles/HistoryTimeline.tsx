"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { PrincipleHistory } from "@/lib/types/principle";
import { VI_LABELS } from "./strings";

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString("vi-VN");
  } catch {
    return iso;
  }
}

export function HistoryTimeline({
  history,
}: {
  history: PrincipleHistory | null;
}) {
  const [openVersion, setOpenVersion] = useState<number | null>(null);
  const versions = history?.versions ?? [];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">{VI_LABELS.btn_view_history}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{VI_LABELS.history_title}</DialogTitle>
          <DialogDescription className="sr-only">
            {VI_LABELS.history_title}
          </DialogDescription>
        </DialogHeader>
        {versions.length === 0 ? (
          <p className="text-muted-foreground p-4 text-center text-sm">
            {VI_LABELS.history_no_versions}
          </p>
        ) : (
          <ul className="max-h-96 space-y-3 overflow-y-auto">
            {versions.map((v) => {
              const isOpen = openVersion === v.version_number;
              return (
                <li
                  key={v.version_number}
                  className="rounded-md border p-3"
                  data-testid={`history-version-${v.version_number}`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenVersion(isOpen ? null : v.version_number)
                    }
                    className="hover:bg-muted/30 flex w-full items-start justify-between gap-2 rounded text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="space-y-1">
                      <div className="font-semibold">
                        {VI_LABELS.history_version(v.version_number)}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {VI_LABELS.history_changed_at}: {formatDate(v.changed_at)}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {VI_LABELS.history_changed_by}: {v.changed_by}
                      </div>
                      {v.change_reason ? (
                        <div className="text-xs">
                          {VI_LABELS.history_change_reason}: {v.change_reason}
                        </div>
                      ) : null}
                    </div>
                  </button>
                  {isOpen ? (
                    <pre className="bg-muted/40 mt-2 max-h-64 overflow-auto rounded p-2 text-xs">
                      {JSON.stringify(v.snapshot, null, 2)}
                    </pre>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
