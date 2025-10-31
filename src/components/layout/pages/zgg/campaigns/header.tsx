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
import { Input } from "@/components/ui/input";
import { useEffect, useState, useMemo } from "react";

import { FilterIcon, CheckIcon, RefreshCcwIcon, Loader2Icon, FilterXIcon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { GGAccountSelector } from "@/components/layout/pages/zgg/common/account-selector";
import { CountrySelector } from "@/components/layout/pages/zgg/common/country-selector";
import { GameSelector } from "@/components/custom/game-selector";

import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";

import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation"; // For Client

export const Header = () => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const { isLoading, doSyncCampaign } = useApiCampaign();

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const campaignId = params.get("campaignId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const status = params.get("status") ?? "";
  const search = params.get("search") ?? "";
  const defaultFromDate = addDays(new Date(), -90);
  const from_date = params.get("from") ? new Date(params.get("from")!) : defaultFromDate;
  const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();

  const haveFilter = params.get("gameId") || params.get("country") || params.get("status") || params.get("search") || params.get("from") != format(defaultFromDate, "yyyy-MM-dd");

  const [searchVal, setSearchVal] = useState<string>(search);

  const [date, setDate] = useState<DateRange | undefined>({
    from: from_date, // 90 days ago
    to: to_date, // today
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    if (date?.from && date?.to) {
      url.searchParams.set("page", "1");
      url.searchParams.set("from", format(date.from, "yyyy-MM-dd"));
      url.searchParams.set("to", format(date.to, "yyyy-MM-dd"));
    }
    window.history.pushState({}, "", url.toString());
  }, [date]);

  /* const handleLayoutChange = (layout: string) => {
    const options = keys?.options ?? {};
    setKeys((preKeys) => ({
      ...preKeys,
      options: { ...options, campaigns: { layout } },
    }));
  }; */


  const handleChangeAdAccount = (adAccountId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", adAccountId);
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
  };
  const handleChangeGame = (gameId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("gameId", gameId);
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
  };
  const handleChangeCountry = (country: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("country", country);
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
  };
  const handleChangeStatus = (status: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("status", status);
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
  };

  const handleSyncCampaign = async () => {
    await doSyncCampaign({ workspaceCode, adAccountId });
    // Reload page
    location.reload();
  };

  const handleClearFilter = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("gameId");
    url.searchParams.delete("country");
    url.searchParams.delete("status");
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

  const handleDate = (date?: DateRange) => {
    setDate(date);
    /* const url = new URL(window.location.href);
    if (date?.from && date?.to) {
      url.searchParams.set("page", "1");
      url.searchParams.set("from", format(date.from, "yyyy-MM-dd"));
      url.searchParams.set("to", format(date.to, "yyyy-MM-dd"));
    } else {
      url.searchParams.delete("from");
      url.searchParams.delete("to");
    }
    window.history.pushState({}, "", url.toString()); */
  };

  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();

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

  const userInfo = keys.userInfo;
  const workspace = keys.workspace;
  // const games = keys.games;
  // const countries = keys.countries;
  const adAccounts = workspace?.manageAdAccounts.filter((adAccount) => adAccount.id.length === 10); // .filter((adAccount) => adAccount.adAccountType === "google");
  const defaultAdAccountId = adAccounts?.[0]?.id ?? "";

  const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];


  const [games, setGames] = useState<any[]>([]);
  useEffect(() => {
    setGames(keys?.games ?? []);
  }, [keys?.games]);

  const [countries, setCountries] = useState<any[]>([]);
  useEffect(() => {
    setCountries(keys?.countries ?? []);
  }, [keys?.countries]);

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

  const filteredCountries = useMemo(() => {
    if (
      Array.isArray(countries) &&
      Array.isArray(workspace?.manageCountries)
    ) {
      return countries.filter(
        (country: any) =>
          workspace.manageCountries.includes(country.code)
      );
    }
    return [];
  }, [countries, workspace?.manageCountries]);

  // if (!userInfo || !adAccounts || !adAccountId) {
  //   return null;
  // }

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
                  <BreadcrumbLink href={`/gg/campaigns/?workspaceCode=${workspaceCode}`}>
                    Google Ad
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Campaigns</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <GGAccountSelector
              adAccounts={adAccounts ?? []}
              handleChangeAdAccount={handleChangeAdAccount}
              defaultAdAccountId={adAccountId ?? defaultAdAccountId}
            />
            {/* <Button disabled={isLoading} variant={"outline"} onClick={handleSyncCampaign}>
              {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <RefreshCcwIcon />}
            </Button> */}
          </div>
        </div>
      </div>
      <div className="mb-2 flex justify-between gap-2 px-4">
        {/* <Tabs defaultValue={"list"} onValueChange={handleLayoutChange}>
          <TabsList>
            <TabsTrigger value="list">
              <ListIcon className="w-4 mr-2" /> List
            </TabsTrigger>
            <TabsTrigger value="board" disabled>
              <SquareKanbanIcon className="w-4 mr-2" /> Board
            </TabsTrigger>
          </TabsList>
        </Tabs> */}

        <CountrySelector
          countries={filteredCountries}
          handleChangeCountry={handleChangeCountry}
          defaultCountry={country}
        />
        <GameSelector games={filteredGames} handleChangeGame={handleChangeGame} defaultGameId={gameId} />
        <Select
          value={status}
          onValueChange={handleChangeStatus}
        >
          <SelectTrigger className="min-w-[150px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="ENABLED">Enabled</SelectItem>
            <SelectItem value="PAUSED">Paused</SelectItem>
          </SelectContent>
        </Select>

        {/* <Select defaultValue={adAccountId ?? defaultAdAccountId} onValueChange={handleChangeAdAccount}>
          <SelectTrigger className="w-[250px] [&>span]:truncate">
            <SelectValue placeholder={adAccountId ?? defaultAdAccountId} />
          </SelectTrigger>
          <SelectContent>
            {adAccounts?.map((adAccount) => (
              <SelectItem key={adAccount.id} value={adAccount.id}>
                {adAccount.name} ({adAccount.id})
              </SelectItem>
            ))}
          </SelectContent>
        </Select> */}

        <Input
          onChange={handleSearch}
          type="text"
          defaultValue={searchVal}
          placeholder="Search..."
        />
        <DatePickerWithRange dateDefault={date} handleDate={handleDate} />

        {haveFilter && <Button variant="ghost" onClick={handleClearFilter} >
          <FilterXIcon /> Clear
        </Button>}
        {/* <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" disabled>
              <FilterIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Filter present</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="cursor-pointer">
                <CheckIcon />
                <span>All campaigns</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">
                <CheckIcon className="opacity-0" />
                <span>Active campaigns</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">
                <CheckIcon className="opacity-0" />
                <span>Disabled campaigns</span>{" "}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="cursor-pointer">
                <span>More filters</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu> */}
      </div>
    </header>
  );
};
