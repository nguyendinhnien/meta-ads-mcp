"use client";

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


export const Header = ({ id }: { id: string }) => {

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
