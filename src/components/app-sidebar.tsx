"use client";

import { LifeBuoyIcon, SendIcon, } from "lucide-react";
import TeamSwitcher from "@/components/team-switcher";
import * as React from "react";

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from "@/components/ui/sidebar";
import { NavSecondary } from "@/components/nav-secondary";
// import { NavProjects } from "@/components/nav-projects";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { AccountSelector } from "@/components/custom/account-selector";
import { UserConfig } from "@/lib/types";

const data = {

  navSecondary: [
    {
      title: "Support",
      url: "#",
      icon: LifeBuoyIcon,
      isDisabled: true,
    },
    {
      title: "Feedback",
      url: "#",
      icon: SendIcon,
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

type AppSidebarProps = {
  userInfo?: UserConfig; // Replace 'any' with a more specific type if available
} & React.ComponentProps<typeof Sidebar>;

const AppSidebar: React.FC<AppSidebarProps> = ({ userInfo, ...props }) => {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
        {/* <AccountSelector /> */}

      </SidebarHeader>
      <SidebarContent>
        <NavMain userInfo={userInfo} />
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
