"use client";

import { Frame, LifeBuoy, Send, GalleryVerticalEnd } from "lucide-react";
import TeamSwitcher from "@/components/team-switcher";
import * as React from "react";

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from "@/components/ui/sidebar";
import { NavSecondary } from "@/components/nav-secondary";
// import { NavProjects } from "@/components/nav-projects";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";

const data = {

  navSecondary: [
    {
      title: "Support",
      url: "#",
      icon: LifeBuoy,
      isDisabled: true,
    },
    {
      title: "Feedback",
      url: "#",
      icon: Send,
      isDisabled: true,
    },
  ],
  // projects: [
  //   {
  //     name: "FB - Truco",
  //     url: "#",
  //     icon: Frame,
  //     isDisabled: true,
  //   },
  // ],
};

const AppSidebar = ({ ...props }: React.ComponentProps<typeof Sidebar>) => {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
        {/* <NavProjects projects={data.projects} /> */}
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
};

export default React.memo(AppSidebar);
