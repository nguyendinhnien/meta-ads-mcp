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
import { useState, useEffect } from "react";

import {
  SquareKanbanIcon,
  FilesIcon,
  FilterIcon,
  CheckIcon,
  ListIcon,
  CalendarIcon,
  RefreshCcwIcon,
  Loader2Icon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { Button } from "@/components/ui/button";

import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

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
import ImageUpload from "./image-upload";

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
                  <BreadcrumbPage>Asset Library</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
      </div>
      <div className="mb-4 flex items-center gap-2 px-4">
        <div>Filter:</div>
        <Select defaultValue={"all"} onValueChange={handleChangeStatus}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="all" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="rounded-full shadow" variant="outline">
              File upload
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-center">Upload your files</DialogTitle>
              <DialogDescription className="text-center">
                The only file upload you will ever need
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <ImageUpload />
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </header>
  );
};
