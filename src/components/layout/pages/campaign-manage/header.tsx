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
import { CampaignConfig, UserConfig } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

export const Header = ({ campaign }: { campaign: CampaignConfig | null; userInfo: UserConfig }) => {
  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="flex items-center gap-2 px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hiddenX md:blockX">
              <BreadcrumbLink href="#">
                {`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-" : ""}`}Facebook Ad
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hiddenX md:blockX" />
            <BreadcrumbItem>
              <BreadcrumbPage>Campaign #{campaign?.campaignPlatformId}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
    </header>
  );
};
