"use client";

import { useCallback, useState } from "react";
import { Loader2Icon } from "lucide-react";
import { GUIDE_ITEMS, type GuideItem } from "../types/guide-types";
import { GuideSidebar } from "./guide-sidebar";

export function GuideSection() {
  const [selectedItem, setSelectedItem] = useState<GuideItem>(GUIDE_ITEMS[0]);
  const [isLoading, setIsLoading] = useState(true);

  const handleSelect = useCallback((item: GuideItem) => {
    setSelectedItem(item);
    setIsLoading(true);
  }, []);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <GuideSidebar selectedId={selectedItem.id} onSelect={handleSelect} />

      <div className="flex flex-col flex-1 min-h-0 min-w-0 relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}
        <iframe
          key={selectedItem.path}
          src={selectedItem.path}
          className="w-full h-full border-0"
          onLoad={() => setIsLoading(false)}
          title={selectedItem.title}
        />
      </div>
    </div>
  );
}
