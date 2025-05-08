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
import { PageConfig } from "@/lib/types";
import { useState, useEffect } from "react";
import { GameSelector } from "@/components/custom/game-selector";
import { CreateUpdatePage } from "./create-update";
import { Button } from "@/components/ui/button";
import { FilterXIcon, SearchIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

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
    params.get("search") ||
    format(from_date, "yyyy-MM-dd") !== format(defaultFromDate, "yyyy-MM-dd");

  const [searchVal, setSearchVal] = useState<string>(search);
  const [openCreatePage, setOpenCreatePage] = useState<boolean>(false);

  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();
  const [date, setDate] = useState<DateRange | undefined>({
    from: from_date, // 90 days ago
    to: to_date, // today
  });

  const handleClearFilter = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("gameId");
    url.searchParams.delete("search");
    url.searchParams.delete("from");
    url.searchParams.delete("to");
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
    setSearchVal("");
    setDate({
      from: defaultFromDate,
      to: new Date(),
    });
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      setSearchVal(e.target.value);
      const url = new URL(window.location.href);
      url.searchParams.set("page", "1");
      url.searchParams.set("search", e.target.value);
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
  const games = keys.games;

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
          <CreateUpdatePage
            workspaceCode={workspaceCode}
            openCreatePage={openCreatePage}
            setOpenCreatePage={setOpenCreatePage}
            triggerRefresh={triggerRefresh}
          />
        </div>
      </div>
      <div className="mb-2 flex justify-between gap-2 px-4">
        <div className="relative flex items-center">
          <Input
            onChange={handleSearch}
            type="text"
            defaultValue={searchVal}
            placeholder="Search..."
            className={`pl-10`}
          />
          <SearchIcon className="text-muted-foreground absolute left-3" size={20} />
        </div>
        <GameSelector games={games} handleChangeGame={handleChangeGame} defaultGameId={gameId} />
        <DatePickerWithRange dateDefault={date} handleDate={handleDate} />
        {haveFilter && <Button variant="ghost" onClick={handleClearFilter} >
          <FilterXIcon /> Clear
        </Button>}
      </div>
    </header>
  );
};
