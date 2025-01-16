"use client";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useKeys } from "@/providers/keys-provider";

import { Button } from "@/components/ui/button";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  SquareKanbanIcon,
  FilesIcon,
  FilterIcon,
  CheckIcon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Header = ({ id }: { id: string }) => {
  const { keys, setKeys } = useKeys();

  const handleLayoutChange = (layout: string) => {
    const options = keys?.options ?? {};
    setKeys((preKeys) => ({ ...preKeys, options: { ...options, workspace: {layout} } }));
  };
  return (
    <header className="flex shrink-0 mt-2 items-centerX items-start gap-2 flex-col">
      <div className="flex items-center gap-2 px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hiddenX md:blockX">
              <BreadcrumbLink href="#">
                Workspace: Marketing Team
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hiddenX md:blockX" />
            <BreadcrumbItem>
              <BreadcrumbPage>Web Payment ZingPlay #{id}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="px-4 mb-4 flex gap-2">
        <Tabs
          defaultValue={keys.options?.workspace?.layout}
          onValueChange={handleLayoutChange}
        >
          <TabsList>
            <TabsTrigger value="board">
              <SquareKanbanIcon className="w-4 mr-2" /> Board
            </TabsTrigger>
            <TabsTrigger value="files">
              <FilesIcon className="w-4 mr-2" /> Files
            </TabsTrigger>
          </TabsList>
          {/* <TabsContent value="account">
                Make changes to your account here.
              </TabsContent>
              <TabsContent value="password">
                Change your password here.
              </TabsContent> */}
        </Tabs>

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
