"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileAssetConfig } from "@/lib/types";
import { useState, useEffect } from "react";

import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { useSearchParams } from "next/navigation";
import UploadSection from "./upload-section";
import ImageUpload from "./image-upload";

import { useKeys } from "@/providers/keys-provider";

export const Header = () => {
  const { keys, setKeys } = useKeys();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const { isLoading, isError, createAsset } = useApiAsset();

  const handleChangeStatus = (status: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("status", status);
    window.history.pushState({}, "", url.toString());
  };

  const handleCreateAsset = async (files: FileAssetConfig[]) => {
    await Promise.all(
      files.map(async (file) => {
        await createAsset(file);
      }),
    );

    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("rand", Math.random().toString());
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
        <UploadSection
          disabled={isLoading}
          multiple={true}
          filesExist={[]}
          onSave={(files) => handleCreateAsset(files)}
        />
      </div>
    </header>
  );
};
