"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { addDays, format } from "date-fns";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FilterXIcon, SearchIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { MemberSelector } from "@/components/custom/member-selector";
import { TypeSelector } from "./type-selector";

export const Header = ({ triggerRefresh }: { triggerRefresh: () => void }) => {
  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);
  const defaultFromDate = addDays(new Date(), -90);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const search = params.get("search") ?? "";
  const gameId = params.get("gameId") ?? "";
  const from_date = params.get("from") ? new Date(params.get("from")!) : defaultFromDate;
  const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();

  const haveFilter =
    params.get("gameId") ||
    params.get("member") ||
    params.get("search") ||
    params.get("id_queue_group") ||
    params.get("type") ||
    format(from_date, "yyyy-MM-dd") !== format(defaultFromDate, "yyyy-MM-dd");

  // const [openCreatePage, setOpenCreatePage] = useState<boolean>(false);

  const [searchValue, setSearchValue] = useState<string>(search);

  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();
  const [date, setDate] = useState<DateRange | undefined>({
    from: from_date, // 90 days ago
    to: to_date, // today
  });

  const handleClearFilter = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("gameId");
    url.searchParams.delete("search");
    url.searchParams.delete("member");
    url.searchParams.delete("type");
    url.searchParams.delete("from");
    url.searchParams.delete("to");
    url.searchParams.delete("id_queue_group");
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
    setDate({
      from: defaultFromDate,
      to: new Date(),
    });
    setSearchValue("");
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    const val = e.target.value.trim();
    setSearchValue(val);

    // Set new timeout
    const timeout = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("page", "1");
      url.searchParams.set("search", val);
      window.history.pushState({}, "", url.toString());
    }, 500);

    setSearchTimeout(timeout);
  };

  const handleChangeGame = (gameId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("gameId", gameId);
    window.history.pushState({}, "", url.toString());
  };

  const handleDate = (date?: DateRange) => {
    setDate(date);
    const url = new URL(window.location.href);
    if (date?.from && date?.to) {
      url.searchParams.set("page", "1");
      url.searchParams.set("from", format(date.from, "yyyy-MM-dd"));
      url.searchParams.set("to", format(date.to, "yyyy-MM-dd"));
    } else {
      url.searchParams.delete("from");
      url.searchParams.delete("to");
    }
    window.history.pushState({}, "", url.toString());
  };

  const userInfo = keys.userInfo;
  const workspace = keys.workspace;

  if (!userInfo) {
    return null;
  }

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
                  <BreadcrumbLink href={`/fb/campaigns/?workspaceCode=${workspaceCode}`}>
                    Facebook Ad
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Activities</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

        </div>
      </div>
      <div className="mb-2 flex justify-between gap-2 px-4">
        <MemberSelector
            members={workspace?.members ?? []}
          />
        <div className="relative flex items-center gap-2">
          {/* <TypeSelector /> */}
          <Input
            onChange={handleSearch}
            type="text"
            value={searchValue}
            placeholder="By name, id"
            className="pl-10"
          />
          <SearchIcon className="text-muted-foreground absolute left-3" size={20} />
        </div>
        {/* <GameSelector games={games} handleChangeGame={handleChangeGame} defaultGameId={gameId} /> */}
        <DatePickerWithRange dateDefault={date} handleDate={handleDate} />
        {haveFilter && <Button variant="ghost" onClick={handleClearFilter} >
          <FilterXIcon /> Clear
        </Button>}
      </div>
    </header>
  );
};
