"use client";

import { SparklesIcon } from "lucide-react";

/**
 * Hyper-inspired welcome — centered headline that sits near the bottom of
 * its container so it visually anchors just above the composer. Quick
 * actions live BELOW the composer (see WelcomeQuickChips wired by
 * ChatThread) — keeps the empty-state focal point on the input itself,
 * matching the reference layout.
 */
export function WelcomeState() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="flex items-center gap-2.5">
        <SparklesIcon className="size-7 text-muted-foreground" aria-hidden />
        <h2 className="text-2xl font-medium text-foreground/80 sm:text-3xl">
          Anh cần em làm gì hôm nay?
        </h2>
      </div>
    </div>
  );
}
