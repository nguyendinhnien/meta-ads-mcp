"use client";

import { useCallback, useEffect, useState } from "react";

import { Loader2Icon } from "lucide-react";

import { GUIDE_ITEMS, type GuideItem, type GuideLang, getGuidePath, getGuideTitle } from "../types/guide-types";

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
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <GuideSidebar
        selectedId={selectedItem.id}
        onSelect={handleSelect}
        locale={locale}
        onLocaleChange={handleLocaleChange}
      />

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {isLoading && (
          <div className="bg-background/60 absolute inset-0 z-10 flex items-center justify-center">
            <Loader2Icon className="text-muted-foreground size-5 animate-spin" />
          </div>
        )}
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          className="h-full w-full border-0"
          onLoad={() => setIsLoading(false)}
          title={getGuideTitle(selectedItem, locale)}
        />
      </div>
    </div>
  );
}
