"use client";

import { type LucideIcon, MoonIcon, SunIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
// import { IconBrightness, type Icon } from "@tabler/icons-react"
import { Switch } from "@/components/ui/switch";
import { useTheme } from "next-themes";
import * as React from "react";
import version from "../../version.json";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function NavSecondary({
  items,
  ...props
}: {
  items: {
    title: string;
    url: string;
    icon: LucideIcon;
    isDisabled: boolean;
  }[];
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="sm" className="text-gray-500">
              {/* <span>Version 1.0.0</span> */}
              <small>
                Version: {version.major}.{version.minor}.{version.revision}
              </small>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {false && items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild size="sm">
                <a
                  href={item.url}
                  className={cn(item.isDisabled && "pointer-events-none opacity-20")}
                >
                  <item.icon />
                  <span>{item.title}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          <SidebarMenu className="group-data-[collapsible=icon]:hidden">
            <SidebarMenuButton asChild>
              <label>
                {resolvedTheme !== "light" ? <MoonIcon /> : <SunIcon />}
                <span>Dark Mode</span>
                {mounted ? (
                  <Switch
                    className="ml-auto"
                    checked={resolvedTheme !== "light"}
                    onCheckedChange={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                  />
                ) : (
                  <Skeleton className="ml-auto h-4 w-8 rounded-full" />
                )}
              </label>
            </SidebarMenuButton>
          </SidebarMenu>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
