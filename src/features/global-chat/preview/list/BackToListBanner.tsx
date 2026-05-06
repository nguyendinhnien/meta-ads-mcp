"use client";

import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  rowCount: number;
  filterLabel?: string;
  onBack: () => void;
}

// Sticky banner rendered above the active edit/duplicate preview when the
// user reached it by clicking a row inside a stashed list_preview. One
// click swaps the active artifact back to the list (selection + scroll
// preserved by ChatPreviewPane / list selection-by-id state).
export function BackToListBanner({ rowCount, filterLabel, onBack }: Props) {
  return (
    <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-1.5 text-xs">
      <span className="flex items-center gap-1.5 truncate text-muted-foreground">
        <span>Đang edit từ list</span>
        {filterLabel ? (
          <span className="truncate font-medium text-foreground">· {filterLabel}</span>
        ) : null}
        <span>· {rowCount} camp</span>
      </span>
      <Button variant="ghost" size="sm" onClick={onBack} className="h-6 shrink-0 px-2 text-xs">
        <ArrowLeftIcon className="mr-1 h-3 w-3" />
        Quay lại danh sách
      </Button>
    </div>
  );
}
