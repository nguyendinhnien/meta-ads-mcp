"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2Icon } from "lucide-react";
import {
  GUIDE_ITEMS,
  getGuidePath,
  getGuideTitle,
  type GuideLang,
  type GuideItem,
} from "../types/guide-types";
import { GuideSidebar } from "./guide-sidebar";

const LOCALE_KEY = "guide-locale";

function getInitialLocale(): GuideLang {
  if (typeof window === "undefined") return "en";
  const stored = localStorage.getItem(LOCALE_KEY);
  return stored === "vi" ? "vi" : "en";
}

export function GuideSection() {
  const [locale, setLocale] = useState<GuideLang>("en");
  const [selectedItem, setSelectedItem] = useState<GuideItem>(GUIDE_ITEMS[0]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setLocale(getInitialLocale());
  }, []);

  const handleLocaleChange = useCallback((lang: GuideLang) => {
    setLocale(lang);
    setIsLoading(true);
    localStorage.setItem(LOCALE_KEY, lang);
  }, []);

  const handleSelect = useCallback((item: GuideItem) => {
    setSelectedItem(item);
    setIsLoading(true);
  }, []);

  const iframeSrc = getGuidePath(selectedItem, locale);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <GuideSidebar
        selectedId={selectedItem.id}
        onSelect={handleSelect}
        locale={locale}
        onLocaleChange={handleLocaleChange}
      />

      <div className="flex flex-col flex-1 min-h-0 min-w-0 relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          className="w-full h-full border-0"
          onLoad={() => setIsLoading(false)}
          title={getGuideTitle(selectedItem, locale)}
        />
      </div>
    </div>
  );
}
