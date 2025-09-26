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
import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { DateRange } from "react-day-picker";
import { MemberSelector } from "@/components/custom/member-selector";
import { CountrySelector } from "@/components/custom/country-selector";
import { GameSelector } from "@/components/custom/game-selector";
import { useKeys } from "@/providers/keys-provider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addDays, format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeftFromLineIcon, ArrowRightFromLineIcon, FilterIcon, FilterXIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { GroupQueueStatusConst, MainQueueActionConst, } from "@/constants/booster-constants";

export const Header = () => {
  const { keys } = useKeys();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  // const status = params.get("status") ?? "all";
  const defaultFromDate = addDays(new Date(), -90); // 3 months ago

  const from_date = params.get("from") ? new Date(params.get("from")!) : defaultFromDate;
  const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();
  const search = params.get("search") ?? "";
  const getParamOrAll = (key: string) => {
    const val = params.get(key);
    return !val || val.trim() === "" ? "all" : val;
  };
  const country = getParamOrAll("country");
  const gameId = getParamOrAll("gameId");
  const member = getParamOrAll("member");
  const operator = getParamOrAll("operator");
  const approver = getParamOrAll("approver");
  const action = getParamOrAll("action");
  const status = getParamOrAll("status");

  const workspace = keys.workspace;
  const countries = keys.countries;
  const games = keys.games;
  const userInfo = keys.userInfo;

  const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];
  const isAdmin = userInfo?.permission?.admin === 1;


  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();
  const [date, setDate] = useState<DateRange | undefined>({
    from: from_date, // 30 days ago
    to: to_date, // today
  });

  const [searchVal, setSearchVal] = useState<string>(search);
  const [expandSearch, setExpandSearch] = useState<boolean>(false);

  // add useEffect to add from to date to URL params
  useEffect(() => {
    const url = new URL(window.location.href);
    if (date?.from) {
      url.searchParams.set("from", format(date.from, "yyyy-MM-dd"));
    } else {
      url.searchParams.delete("from");
    }
    if (date?.to) {
      url.searchParams.set("to", format(date.to, "yyyy-MM-dd"));
    } else {
      url.searchParams.delete("to");
    }

    // setSearchVal(search);

    window.history.pushState({}, "", url.toString());
  }, [date, searchParams]);

  const handleDate = (date?: DateRange) => {
    setDate(date);
  };
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    console.log("handleSearch", e.target.value);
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
  const handleChangeFilter = (type: string, val: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set(type, val);
    window.history.pushState({}, "", url.toString());
  };
  const handleChangeCountry = (country: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("country", country);
    window.history.pushState({}, "", url.toString());
  };
  const handleChangeGame = (gameId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("gameId", gameId);
    window.history.pushState({}, "", url.toString());
  };
  const handleClearSearch = () => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.delete("page");
    url.searchParams.delete("search");
    url.searchParams.delete("country");
    url.searchParams.delete("gameId");
    url.searchParams.delete("operator");
    url.searchParams.delete("approver");
    url.searchParams.delete("member");
    url.searchParams.delete("action");
    url.searchParams.delete("status");
    window.history.pushState({}, "", url.toString());

    setSearchVal("");
  };

  const haveFilters = () => {
    return (
      searchVal ||
      country !== "all" ||
      gameId !== "all" ||
      member !== "all" ||
      operator !== "all" ||
      approver !== "all" ||
      status !== "all" ||
      action !== "all"
    );
  };

  const filteredCountries = useMemo(() => {
    if (Array.isArray(countries) && Array.isArray(workspace?.manageCountries)) {
      return countries.filter(
        (country: any) => workspace.manageCountries.includes(country.code)
      );
    }
    return [];
  }, [countries, workspace?.manageCountries]);

  const filteredGames = useMemo(() => {
    if (
      Array.isArray(games) &&
      Array.isArray(workspace?.manageGames) &&
      Array.isArray(userManageGames)
    ) {
      return games.filter(
        (game: any) =>
          workspace.manageGames.includes(game.appNameID) &&
          userManageGames.includes(game.appNameID)
      );
    }
    return [];
  }, [games, workspace?.manageGames, userManageGames]);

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
                  <BreadcrumbLink href="#">Facebook Ad</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Approval Workflow</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
      </div>
      <div className="mb-4 flex items-center gap-2 px-4">
        <div className={cn("overflow-hidden transition-all duration-500 ease-in-out flex items-center gap-2", (expandSearch || haveFilters()) ? "w-full" : "w-[530px]")}>
          <DatePickerWithRange dateDefault={date} handleDate={handleDate} />

          <CountrySelector
            countries={filteredCountries}
            handleChangeCountry={handleChangeCountry}
            defaultCountry={country}
            isActive={country !== "all"}
          />
          <GameSelector games={filteredGames} handleChangeGame={handleChangeGame} defaultGameId={gameId} isActive={gameId !== "all"} />
          {isAdmin && <MemberSelector type="all" members={workspace?.members ?? []} isActive={member !== "all"} />}
          {/* <Select value={operator} onValueChange={(val) => handleChangeFilter("operator", val)}>
            <SelectTrigger className="w-[140px] flex-[0_0_auto]">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All operators</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select> */}
          {/* <MemberSelector type="approver" members={workspace?.members ?? []} /> */}

          <Select value={action} onValueChange={(val) => handleChangeFilter("action", val)}>
            <SelectTrigger className={cn("w-[120px] flex-[0_0_auto] truncate", action !== "all" ? "bg-white dark:bg-slate-800 " : "")}>
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              {MainQueueActionConst.map((action) => (
                <SelectItem key={action.value} value={action.value}>
                  {action.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(val) => handleChangeFilter("status", val)}>
            <SelectTrigger className={cn("w-[120px] flex-[0_0_auto] truncate", status !== "all" ? "bg-white dark:bg-slate-800 " : "")}>
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {GroupQueueStatusConst.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            className={cn(searchVal != '' && "bg-white dark:bg-slate-800", "w-[120px] md:w-[150px]")}
            onChange={handleSearch}
            type="text"
            value={searchVal}
            placeholder="By name, id"
          />
        </div>

        {!haveFilters() && <Button variant={"ghost"} size={"icon"} onClick={() => setExpandSearch(!expandSearch)}  >{expandSearch ? <ArrowLeftFromLineIcon /> : <ArrowRightFromLineIcon />}</Button>}
        {haveFilters() && <Button variant={"ghost"} size={"icon"} onClick={handleClearSearch}  ><FilterXIcon /></Button>}
      </div>
    </header>
  );
};
