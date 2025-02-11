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

  const handleChangeStatus = (status: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("status", status);
    window.history.pushState({}, "", url.toString());
  };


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
                  <BreadcrumbPage>Queue</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

        </div>
      </div>
      <div className="px-4 mb-4 flex items-center gap-2">
        <div>Filter:</div>
        <Select
          defaultValue={"all"}
          onValueChange={handleChangeStatus}
        >
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="all" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
                  All
                </SelectItem>
            <SelectItem value="pending">
                  Pending
                </SelectItem>
            <SelectItem value="done">
                  Done
                </SelectItem>
            <SelectItem value="failed">
                  Failed
                </SelectItem>

          </SelectContent>
        </Select>

      </div>
    </header>
  );
};
