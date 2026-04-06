"use client";

import { useMemo } from "react";

import { FolderTreeIcon, MessageSquareMoreIcon } from "lucide-react";

import { GUIDE_ITEMS, type GuideItem, type GuideLang, getGuideCategory, getGuideTitle } from "../types/guide-types";

const ICON_MAP = {
  MessageSquareMoreIcon,
  FolderTreeIcon,
} as const;

interface GuideSidebarProps {
  selectedId: string;
  onSelect: (item: GuideItem) => void;
  locale: GuideLang;
  onLocaleChange: (lang: GuideLang) => void;
}

export function GuideSidebar({ selectedId, onSelect, locale, onLocaleChange }: GuideSidebarProps) {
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
    <div className="flex w-[240px] shrink-0 flex-col overflow-hidden border-r">
      <div className="flex shrink-0 items-center justify-between border-b px-3 py-2">
        <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {locale === "vi" ? "Hướng dẫn" : "User Guide"}
        </span>
        <div className="bg-muted flex items-center gap-0.5 rounded-md border p-0.5">
          <button
            onClick={() => onLocaleChange("en")}
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
              locale === "en"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            EN
          </button>
          <button
            onClick={() => onLocaleChange("vi")}
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
              locale === "vi"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            VI
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {Array.from(grouped.entries()).map(([category, items]) => (
          <div key={category} className="mb-3">
            <div className="text-muted-foreground px-2 py-1 text-[10px] font-semibold tracking-wider uppercase">
              {getGuideCategory(items[0], locale)}
            </div>
            {items.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isActive = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{getGuideTitle(item, locale)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );
}
