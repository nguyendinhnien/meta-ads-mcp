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
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { DateRange } from "react-day-picker";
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
import { MainQueueActionConst } from "@/constants/booster-constants";

export const Header = () => {

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  // const status = params.get("status") ?? "all";
  const defaultFromDate = addDays(new Date(), -360); // 360 days ago

  const from_date = params.get("from") ? new Date(params.get("from")!) : defaultFromDate;
  const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();
  const search = params.get("search") ?? "";
  const country = params.get("country") ?? "all";
  const gameId = params.get("gameId") ?? "all";
  const operator = params.get("operator") ?? "all";
  const approver = params.get("approver") ?? "all";
  const action = params.get("action") ?? "all";


  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();
  const [date, setDate] = useState<DateRange | undefined>({
    from: from_date, // 30 days ago
    to: to_date, // today
  });

  const [searchVal, setSearchVal] = useState<string>(search);
  const [expandSearch, setExpandSearch] = useState<boolean>(false);

  const handleDate = (date?: DateRange) => {
    setDate(date);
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
  const handleChangeFilter = (type: string, val: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set(type, val);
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
    url.searchParams.delete("action");
    url.searchParams.delete("from");
    url.searchParams.delete("to");
    window.history.pushState({}, "", url.toString());
  };

  const haveFilters = () => {
    return (
      searchVal ||
      country !== "all" ||
      gameId !== "all" ||
      operator !== "all" ||
      approver !== "all" ||
      action !== "all"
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
        <div className={cn("overflow-hidden transition-all duration-500 ease-in-out flex items-center gap-2", (expandSearch || haveFilters()) ? "w-full" : "w-[250px]")}>
          {/* <div>Filter:</div> */}
          <Select value={country} onValueChange={(val) => handleChangeFilter("country", val)}>
            <SelectTrigger className="w-[140px] flex-[0_0_auto]">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All countries</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Select value={gameId} onValueChange={(val) => handleChangeFilter("gameId", val)}>
            <SelectTrigger className="w-[100px] flex-[0_0_auto]">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All apps</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Select value={operator} onValueChange={(val) => handleChangeFilter("operator", val)}>
            <SelectTrigger className="w-[140px] flex-[0_0_auto]">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All operators</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Select value={approver} onValueChange={(val) => handleChangeFilter("approver", val)}>
            <SelectTrigger className="w-[140px] flex-[0_0_auto]">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All approvers</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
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
          <DatePickerWithRange dateDefault={date} handleDate={handleDate} />

          <Input
            className="w-[120px] md:w-[150px]"
            onChange={handleSearch}
            type="text"
            value={searchVal}
            placeholder="Search..."
          />
        </div>

        {!haveFilters() && <Button variant={"ghost"} size={"icon"} onClick={() => setExpandSearch(!expandSearch)}  >{expandSearch ? <ArrowLeftFromLineIcon /> : <ArrowRightFromLineIcon />}</Button>}
        {haveFilters() && <Button variant={"ghost"} size={"icon"} onClick={handleClearSearch}  ><FilterXIcon /></Button>}
      </div>
    </header>
  );
};
