"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VI_LABELS } from "./strings";

const SEARCH_DEBOUNCE_MS = 300;
type ActiveFilter = "all" | "true" | "false";
type ScopeFilter = "all" | "mine";

export function AppsHeader({
  search,
  active,
  scope,
  canCreate,
  onSearchChange,
  onActiveChange,
  onScopeChange,
}: {
  search: string;
  active: ActiveFilter;
  scope: ScopeFilter;
  canCreate: boolean;
  onSearchChange: (next: string) => void;
  onActiveChange: (next: ActiveFilter) => void;
  onScopeChange: (next: ScopeFilter) => void;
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

      <Select value={active} onValueChange={(v) => onActiveChange(v as ActiveFilter)}>
        <SelectTrigger className="w-40" aria-label={VI_LABELS.filter_active}>
          <SelectValue placeholder={VI_LABELS.filter_active} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{VI_LABELS.filter_active_all}</SelectItem>
          <SelectItem value="true">{VI_LABELS.filter_active_true}</SelectItem>
          <SelectItem value="false">{VI_LABELS.filter_active_false}</SelectItem>
        </SelectContent>
      </Select>

      <Select value={scope} onValueChange={(v) => onScopeChange(v as ScopeFilter)}>
        <SelectTrigger className="w-44" aria-label={VI_LABELS.filter_scope}>
          <SelectValue placeholder={VI_LABELS.filter_scope} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{VI_LABELS.filter_scope_all}</SelectItem>
          <SelectItem value="mine">{VI_LABELS.filter_scope_mine}</SelectItem>
        </SelectContent>
      </Select>

      {canCreate && (
        <Button asChild>
          <Link href="/knowledge/apps/new">
            <PlusIcon className="mr-1 size-4" />
            {VI_LABELS.btn_new_app}
          </Link>
        </Button>
      )}
    </div>
  );
}
