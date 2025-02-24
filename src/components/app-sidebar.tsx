"use client";

import { Command, Frame, LifeBuoy, Send, GalleryVerticalEnd, AudioWaveform } from "lucide-react";
import { TeamSwitcher } from "@/components/team-switcher";
import Image from "next/image";
import * as React from "react";
import Link from "next/link";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { NavSecondary } from "@/components/nav-secondary";
// import { NavProjects } from "@/components/nav-projects";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";

const data = {
  user: {
    name: "quangdn3",
    email: "m@example.com",
    avatar: "/assets/images/quangdn3.jpg",
  },
  workspaces: [
    {
      workspace_code: "workspace_xd6ydywv6xk6wgyth9r5wson7",
      name: "Business Development",
      logo: GalleryVerticalEnd,
    },
  ],
  navMain: [
    /* {
      title: "Tags",
      url: "#",
      icon: TagsIcon,
      isDisabled: true,
      items:[]
    }, */
    /* {
      title: "Facebook Ad",
      url: "/fb/campaigns",
      icon: SquareTerminal,
      isActive: true,

      items: [
        {
          title: "Campaigns",
          url: "/fb/campaigns",
        },
        {
          title: "Queue",
          url: "/fb/queue",
          isDisabled: false,
        },
        {
          title: "Configurations",
          url: "#",
          isDisabled: true,
        },
      ],
    }, */
    /* {
      title: "Google Ad",
      url: "#",
      icon: Bot,
      isDisabled: true,

      items: [
        {
          title: "Campaigns",
          url: "#",
        },
        {
          title: "Queue",
          url: "#",
        },
        {
          title: "Configurations",
          url: "#",
        },
      ],
    }, */
    /* {
      title: "Settings",
      url: "#",
      icon: Settings2,
      isDisabled: true,
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
        },
      ],
    }, */
  ],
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
  projects: [
    {
      name: "FB - Truco",
      url: "#",
      icon: Frame,
      isDisabled: true,
    },
    {
      name: "GG - Tongits",
      url: "#",
      icon: Frame,
      isDisabled: true,
    },
  ],
};

const AppSidebar = ({ ...props }: React.ComponentProps<typeof Sidebar>) => {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <TeamSwitcher workspaces={data.workspaces} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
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
