"use client";
import { useState, useEffect } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Input } from "@/components/ui/input";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  SquareKanbanIcon,
  FilesIcon,
  FilterIcon,
  CheckIcon,
  ListIcon,
  CalendarIcon,
  RefreshCcwIcon,
  Loader2Icon
} from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";

import { addDays, format } from "date-fns";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useSearchParams } from "next/navigation";

import { useKeys } from "@/providers/keys-provider";

export const Header = () => {
  const { keys, setKeys } = useKeys();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const { isLoading, isError, doSyncCampaign } = useApiCampaign();

  const adId = params.get("adId") ?? "";
  const search = params.get("search") ?? "";
  const defaultFromDate = addDays(new Date(), -90);
  const from_date = params.get("from")
    ? new Date(params.get("from")!)
    : defaultFromDate;
  const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();

  const [searchVal, setSearchVal] = useState<string>(search);

  const [date, setDate] = useState<DateRange | undefined>({
    from: from_date, // 90 days ago
    to: to_date, // today
  });

  const handleLayoutChange = (layout: string) => {
    const options = keys?.options ?? {};
    setKeys((preKeys) => ({
      ...preKeys,
      options: { ...options, campaigns: { layout } },
    }));
  };

  const handleChangeAdAccount = (adId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("adId", adId);
    window.history.pushState({}, "", url.toString());
  };

  const handleSyncCampaign = async () => {
    await doSyncCampaign({ adId });
    // Reload page
    location.reload();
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
  const adAccounts = userInfo?.manageAdAccounts;


  const defaultAdId = adAccounts?.[0].id ?? "";

  if (!userInfo || !adAccounts || !adId) {
    return null;
  }

  return (
    <header className="flex shrink-0 mt-2 items-centerX items-start gap-2 flex-col">
      <div className="px-4 w-full">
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
                  <BreadcrumbPage>Campaigns</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <Button disabled={isLoading} variant={"outline"} onClick={handleSyncCampaign}>
              {isLoading?<Loader2Icon className="h-5 w-5 animate-spin" />: <RefreshCcwIcon />}
            </Button>
            <Button disabled>Create Campaign</Button>
          </div>
        </div>
      </div>
      <div className="px-4 mb-4 flex gap-2">
        <Tabs defaultValue={"list"} onValueChange={handleLayoutChange}>
          <TabsList>
            <TabsTrigger value="list">
              <ListIcon className="w-4 mr-2" /> List
            </TabsTrigger>
            <TabsTrigger value="board" disabled>
              <SquareKanbanIcon className="w-4 mr-2" /> Board
            </TabsTrigger>
          </TabsList>
          {/* <TabsContent value="account">
                Make changes to your account here.
              </TabsContent>
              <TabsContent value="password">
                Change your password here.
              </TabsContent> */}
        </Tabs>

        <Select
          defaultValue={adId ?? defaultAdId}
          onValueChange={handleChangeAdAccount}
        >
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder={adId ?? defaultAdId} />
          </SelectTrigger>
          <SelectContent>
            {adAccounts?.map((adAccount) => (
              <SelectItem key={adAccount.id} value={adAccount.id}>
                {adAccount.name} ({adAccount.id})
              </SelectItem>
            ))}
            {/* <SelectItem value="default">Ad account #17858828858252</SelectItem> */}
          </SelectContent>
        </Select>

        <Input
          onChange={handleSearch}
          type="text"
          defaultValue={searchVal}
          placeholder="Search..."
        />
        <DatePickerWithRange dateDefault={date} handleDate={handleDate} />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" disabled>
              <FilterIcon /> Filter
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
        </DropdownMenu>
      </div>
    </header>
  );
};
