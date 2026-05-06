"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PRINCIPLE_DOMAINS, type PrincipleDomain } from "@/lib/types/principle";
import { VI_LABELS, domainLabel } from "./strings";

const SEARCH_DEBOUNCE_MS = 300;
const ALL_DOMAINS = "__all__";

export function PrinciplesHeader({
  search,
  domain,
  showArchived,
  onSearchChange,
  onDomainChange,
  onShowArchivedChange,
}: {
  search: string;
  domain: PrincipleDomain | undefined;
  showArchived: boolean;
  onSearchChange: (next: string) => void;
  onDomainChange: (next: PrincipleDomain | undefined) => void;
  onShowArchivedChange: (next: boolean) => void;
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

      <Select
        value={domain ?? ALL_DOMAINS}
        onValueChange={(v) =>
          onDomainChange(v === ALL_DOMAINS ? undefined : (v as PrincipleDomain))
        }
      >
        <SelectTrigger
          className="w-48"
          aria-label={VI_LABELS.filter_domain}
        >
          <SelectValue placeholder={VI_LABELS.filter_domain} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_DOMAINS}>{VI_LABELS.filter_all}</SelectItem>
          {PRINCIPLE_DOMAINS.map((d) => (
            <SelectItem key={d} value={d}>
              {domainLabel(d)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2">
        <Checkbox
          id="principles-show-archived"
          checked={showArchived}
          onCheckedChange={(v) => onShowArchivedChange(v === true)}
        />
        <Label
          htmlFor="principles-show-archived"
          className="cursor-pointer text-sm font-normal"
        >
          {VI_LABELS.filter_show_archived}
        </Label>
      </div>

      <Button asChild>
        <Link href="/knowledge/principles/new">
          <PlusIcon className="mr-1 size-4" />
          {VI_LABELS.btn_new_principle}
        </Link>
      </Button>
    </div>
  );
}
