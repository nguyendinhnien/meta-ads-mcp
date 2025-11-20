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
import { useEffect, useState } from "react";

import { FilterXIcon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";

import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation"; // For Client
import { GGAccountSelector } from "../common/account-selector";

export const Header = () => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));

  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const search = params.get("search") ?? "";
  const action = params.get("action") ?? "";
  const status = params.get("status") ?? "";
  const defaultFromDate = addDays(new Date(), -90);
  const from_date = params.get("from") ? new Date(params.get("from")!) : defaultFromDate;
  const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();

  const haveFilter = params.get("gameId") || params.get("country") || params.get("search") || params.get("action") || params.get("status") || params.get("from") != format(defaultFromDate, "yyyy-MM-dd");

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

  const handleClearFilter = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("gameId");
    url.searchParams.delete("country");
    url.searchParams.delete("search");
    url.searchParams.delete("action");
    url.searchParams.delete("status");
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
  const games = keys.games;
  const countries = keys.countries;
  const adAccounts = workspace?.manageAdAccounts.filter((adAccount) => adAccount.id.length == 10);
  const defaultAdAccountId = adAccounts?.[0]?.id ?? "";

  // if (!userInfo || !adAccounts || !adAccountId) {
  //   return null;
  // }

  const handleChangeAdAccount = (adAccountId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", adAccountId);
    window.history.pushState({}, "", url.toString());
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
                  <BreadcrumbLink href={`/gg/campaigns/?workspaceCode=${workspaceCode}`}>
                    Google Ad
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Media Library</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            {/* <GGAccountSelector
              adAccounts={adAccounts ?? []}
              handleChangeAdAccount={handleChangeAdAccount}
              defaultAdAccountId={adAccountId ?? defaultAdAccountId}
            /> */}
          </div>
        </div>
      </div>
      {/* <div className="mb-2 flex justify-between gap-2 px-4">
        <Input
          onChange={handleSearch}
          type="text"
          defaultValue={searchVal}
          placeholder="Search..."
        />
        <div className="mb-4 flex items-center">
          <Select
            value={action}
            onValueChange={(value) => {
              const url = new URL(window.location.href);
              url.searchParams.set("action", value);
              url.searchParams.set("page", "1");
              window.history.pushState({}, "", url.toString());
            }}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="All Actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="create">Create</SelectItem>
              <SelectItem value="update">Update</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="mb-4 flex items-center">
          <Select
            value={status}
            onValueChange={(value) => {
              const url = new URL(window.location.href);
              url.searchParams.set("status", value);
              url.searchParams.set("page", "1");
              window.history.pushState({}, "", url.toString());
            }}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DatePickerWithRange dateDefault={date} handleDate={handleDate} />

        {haveFilter && <Button variant="ghost" onClick={handleClearFilter} >
          <FilterXIcon /> Clear
        </Button>}
      </div> */}
    </header>
  );
};
