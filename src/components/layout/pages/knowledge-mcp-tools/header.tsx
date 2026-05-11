"use client";
import { useEffect, useRef, useState } from "react";
import { BotIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { McpToolGroup } from "@/lib/types/mcp-tool";
import { VI_LABELS } from "./strings";

const SEARCH_DEBOUNCE_MS = 300;

export type GroupFilter = "all" | McpToolGroup;

const FILTERS: { key: GroupFilter; label: string }[] = [
  { key: "all", label: VI_LABELS.filter_all },
  { key: "analysis", label: VI_LABELS.filter_analysis },
  { key: "metric", label: VI_LABELS.filter_metric },
];

export function McpToolsHeader({
  search,
  selectedGroup,
  counts,
  onSearchChange,
  onGroupChange,
}: {
  search: string;
  selectedGroup: GroupFilter;
  counts: Record<GroupFilter, number>;
  onSearchChange: (next: string) => void;
  onGroupChange: (next: GroupFilter) => void;
}) {
  const [localSearch, setLocalSearch] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (localSearch !== search) onSearchChange(localSearch);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch]);

  return (
    <div className="px-4 py-3">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-bold">{VI_LABELS.page_title}</h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/integrations/claude-desktop">
            <BotIcon className="size-4" />
            {VI_LABELS.nav_integration_label}
          </Link>
        </Button>
        <div className="relative">
          <SearchIcon className="text-muted-foreground absolute left-2 top-1/2 size-4 -translate-y-1/2" />
          <Input
            aria-label={VI_LABELS.search_placeholder}
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={VI_LABELS.search_placeholder}
            className="w-72 pl-8"
          />
        </div>
      </div>
      <p className="text-muted-foreground mb-3 text-sm">
        {VI_LABELS.page_subtitle}
      </p>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.key}
            variant={selectedGroup === f.key ? "default" : "outline"}
            size="sm"
            onClick={() => onGroupChange(f.key)}
            data-testid={`mcp-tools-filter-${f.key}`}
            className={cn(selectedGroup === f.key && "shadow-sm")}
          >
            {f.label}
            <Badge variant="secondary" className="ml-2 text-xs">
              {counts[f.key] ?? 0}
            </Badge>
          </Button>
        ))}
      </div>
    </div>
  );
}
