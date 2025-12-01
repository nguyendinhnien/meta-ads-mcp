"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterXIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Header = () => {

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const status = params.get("status") ?? "all";
  const search = params.get("search") ?? "";
  const id = params.get("id") ?? "";
  const [searchVal, setSearchVal] = useState<string>(search);

  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();


  const handleChangeStatus = (status: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("status", status);
    url.searchParams.delete("id");

    window.history.pushState({}, "", url.toString());
  };

  const handleClearSearch = () => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.delete("page");
    url.searchParams.delete("search");
    url.searchParams.delete("id");
    url.searchParams.delete("status");
    window.history.pushState({}, "", url.toString());

    setSearchVal("");
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {


    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    setSearchVal(e.target.value);
    // Set new timeout
    const timeout = setTimeout(() => {

      const url = new URL(window.location.href);
      url.searchParams.set("page", "1");
      url.searchParams.set("search", e.target.value);
      window.history.pushState({}, "", url.toString());
    }, 500);

    setSearchTimeout(timeout);

  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // skip enter key
    if (e.key === "Enter") {
      e.preventDefault();
      return;
    }
  };

  const haveFilters = () => {
    return (
      searchVal ||
      status !== "all" ||
      id != ""
    );
  };

  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hiddenX md:blockX">
                  <BreadcrumbLink href="#">Machine</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Session</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
      </div>
      <div className="mb-4 flex items-center gap-2 px-4">
        <div>Filter:</div>
        <Input
          id="search"
          onChange={handleSearch}
          onKeyDown={handleKeyDown}
          type="text"
          value={searchVal}
          placeholder="By name"
          autoComplete="on"
        />
        {/* <Select value={status} onValueChange={handleChangeStatus}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="all" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select> */}
        {haveFilters() && <Button variant={"ghost"} size={"icon"} onClick={handleClearSearch}  ><FilterXIcon /></Button>}
      </div>
    </header>
  );
};
