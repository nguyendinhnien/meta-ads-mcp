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
import { CampaignConfig, UserConfig } from "@/lib/types";


export const Header = ({ campaign, userInfo }: { campaign: CampaignConfig | null; userInfo: UserConfig}) => {

  return (
    <header className="flex shrink-0 mt-2 items-centerX items-start gap-2 flex-col">
      <div className="flex items-center gap-2 px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hiddenX md:blockX">
              <BreadcrumbLink href="#">
              Facebook Ad
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hiddenX md:blockX" />
            <BreadcrumbItem>
              <BreadcrumbPage>Clone Campaign #{campaign?.campaignPlatformId}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

    </header>
  );
};
