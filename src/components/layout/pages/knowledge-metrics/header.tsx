"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VI_LABELS } from "./strings";

const SEARCH_DEBOUNCE_MS = 300;

export function MetricsHeader({
  search,
  canCreate,
  onSearchChange,
}: {
  search: string;
  canCreate: boolean;
  onSearchChange: (next: string) => void;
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
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <h1 className="mr-auto text-xl font-bold">{VI_LABELS.page_title_list}</h1>

      <div className="relative">
        <SearchIcon className="text-muted-foreground absolute left-2 top-1/2 size-4 -translate-y-1/2" />
        <Input
          aria-label={VI_LABELS.search_placeholder}
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder={VI_LABELS.search_placeholder}
          className="w-64 pl-8"
        />
      </div>

      {canCreate && (
        <Button asChild>
          <Link href="/knowledge/metrics/new">
            <PlusIcon className="mr-1 size-4" />
            {VI_LABELS.btn_new_metric}
          </Link>
        </Button>
      )}
    </div>
  );
}
