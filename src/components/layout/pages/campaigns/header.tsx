"use client";
import { useState } from "react";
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
} from "lucide-react";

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

import { useKeys } from "@/providers/keys-provider";

export const Header = ({ id }: { id: string }) => {
  const { keys, setKeys } = useKeys();

  const handleLayoutChange = (layout: string) => {
    const options = keys?.options ?? {};
    setKeys((preKeys) => ({
      ...preKeys,
      options: { ...options, campaigns: { layout } },
    }));
  };
  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(2022, 0, 20),
    to: addDays(new Date(2022, 0, 20), 20),
  });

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
          <Button>Create Campaign</Button>
        </div>
      </div>
      <div className="px-4 mb-4 flex gap-2">
        <Tabs defaultValue={"list"} onValueChange={handleLayoutChange}>
          <TabsList>
            <TabsTrigger value="list">
              <ListIcon className="w-4 mr-2" /> List
            </TabsTrigger>
            <TabsTrigger value="board">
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

        <Select defaultValue="default">
          <SelectTrigger className="w-[300px]">
            <SelectValue placeholder="Ad account #17858828858252" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="default">Ad account #17858828858252</SelectItem>
          </SelectContent>
        </Select>

        <Input type="text" placeholder="Search..." />
        <DatePickerWithRange />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost">
              <FilterIcon /> Filter
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Filter present</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="cursor-pointer">
                <CheckIcon />
                <span>All tasks</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">
                <CheckIcon className="opacity-0" />
                <span>All active tasks</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">
                <CheckIcon className="opacity-0" />
                <span>My active tasks</span>{" "}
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
