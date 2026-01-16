"use client";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FilterXIcon } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export const Header = memo(() => {
  const params = useSearchParams();
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const status = params.get("status") ?? "all";
  const search = params.get("search") ?? "";
  const id = params.get("id") ?? "";
  const [searchVal, setSearchVal] = useState<string>(search);

  // Sync search value with URL params
  useEffect(() => {
    setSearchVal(search);
  }, [search]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const handleClearSearch = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("page");
    url.searchParams.delete("search");
    url.searchParams.delete("id");
    url.searchParams.delete("status");
    window.history.pushState({}, "", url.toString());

    setSearchVal("");
  }, []);

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    // Clear any existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setSearchVal(value);

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("page", "1");

      if (value) {
        url.searchParams.set("search", value);
      } else {
        url.searchParams.delete("search");
      }

      window.history.pushState({}, "", url.toString());
    }, 500);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
    }
  }, []);

  const hasFilters = searchVal || status !== "all" || id !== "";

  return (
    <header className="mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">Machine</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Session</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
      </div>
      <div className="mb-4 flex items-center gap-2 px-4">
        <span className="text-sm text-muted-foreground">Filter:</span>
        <Input
          id="search"
          type="text"
          value={searchVal}
          onChange={handleSearch}
          onKeyDown={handleKeyDown}
          placeholder="By name"
          autoComplete="on"
          className="max-w-xs"
        />
        {hasFilters && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClearSearch}
            aria-label="Clear filters"
          >
            <FilterXIcon className="h-4 w-4" />
          </Button>
        )}
      </div>
    </header>
  );
});

Header.displayName = "Header";
