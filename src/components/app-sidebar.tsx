"use client"

import * as React from "react"
import Image from "next/image"
import {
  BookOpen,
  Bot,
  Command,
  Frame,
  LifeBuoy,
  Map,
  PieChart,
  Send,
  Settings2,
  SquareTerminal,
  GalleryVerticalEnd,
  AudioWaveform, TagsIcon
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavProjects } from "@/components/nav-projects"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
// import { TeamSwitcher } from "@/components/team-switcher"

const data = {
  user: {
    name: "quangdn3",
    email: "m@example.com",
    avatar: "/assets/images/quangdn3.jpg",
  },
  teams: [
    {
      name: "Acme Inc",
      logo: GalleryVerticalEnd,
      plan: "Enterprise",
    },
    {
      name: "Acme Corp.",
      logo: AudioWaveform,
      plan: "Startup",
    },
    {
      name: "Evil Corp.",
      logo: Command,
      plan: "Free",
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
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
      {/* <TeamSwitcher teams={data.teams} /> */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Image
                    src="/assets/images/zps_icon_square_bg_white.jpg"
                    alt="ZPS"
                    width={32}
                    height={32}></Image>
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">The Creator</span>
                  <span className="truncate text-xs">ZPS</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        {/* <NavProjects projects={data.projects} /> */}
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
