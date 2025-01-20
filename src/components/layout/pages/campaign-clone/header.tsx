"use client";
import { useKeys } from "@/providers/keys-provider";

import { Button } from "@/components/ui/button";
import {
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DropdownMenuSeparator,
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

    </header>
  );
};
