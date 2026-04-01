"use client";

import { useMemo } from "react";
import { MessageSquareMoreIcon, FolderTreeIcon } from "lucide-react";
import { GUIDE_ITEMS, type GuideItem } from "../types/guide-types";

const ICON_MAP = {
  MessageSquareMoreIcon,
  FolderTreeIcon,
} as const;

interface GuideSidebarProps {
  selectedId: string;
  onSelect: (item: GuideItem) => void;
}

export function GuideSidebar({ selectedId, onSelect }: GuideSidebarProps) {
  const grouped = useMemo(() => {
    const map = new Map<string, GuideItem[]>();
    for (const item of GUIDE_ITEMS) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return map;
  }, []);

  return (
    <div className="w-[240px] shrink-0 border-r flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          User Guide
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {Array.from(grouped.entries()).map(([category, items]) => (
          <div key={category} className="mb-3">
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {category}
            </div>
            {items.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isActive = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{item.title}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );
}
