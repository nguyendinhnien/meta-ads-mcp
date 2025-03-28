"use client";

import { Frame, LifeBuoy, Send, GalleryVerticalEnd } from "lucide-react";
import TeamSwitcher from "@/components/team-switcher";
import * as React from "react";

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from "@/components/ui/sidebar";
import { NavMainAdmin } from "@/components/nav-main-admin";
import { NavSecondary } from "@/components/nav-secondary";
// import { NavProjects } from "@/components/nav-projects";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import Image from "next/image";

const AppSidebar = ({ ...props }: React.ComponentProps<typeof Sidebar>) => {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
            <Image
              src="/assets/images/zps_icon_square_bg_white.jpg"
              alt="ZPS"
              width={32}
              height={32}
            ></Image>
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? "QC-" : ""}UA-Booster`}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMainAdmin />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
};

export default React.memo(AppSidebar);
