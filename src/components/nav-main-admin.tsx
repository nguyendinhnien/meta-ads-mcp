"use client";

import {
  Building2Icon,
  Settings2Icon,
  UsersIcon,
  ChevronRightIcon,
  type LucideIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { GoogleAdsIcon, FacebookIcon } from "@/components/custom/icons";
import { RunQueue } from "@/components/layout/pages/queue/run-queue";
import { cn } from "@/lib/utils";

export function NavMainAdmin() {
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  // get current url path, if contains /fb/apps or /fb/pages then show the sidebar
  const isShowUser =
    window.location.pathname.includes("/fb/apps") || window.location.pathname.includes("/fb/pages");
  const isShowWorkspace =
    window.location.pathname.includes("/admin/workspaces") ||
    window.location.pathname.includes("/fb/queue") ||
    window.location.pathname.includes("/fb/asset-library") ||
    window.location.pathname.includes("/fb/configuration");

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Administrator</SidebarGroupLabel>
      <SidebarMenu>
        <Collapsible
          asChild
          defaultOpen={isShowWorkspace}
          disabled={false}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Facebook Ad">
                <Building2Icon />
                <span>Workspaces</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link href={`/admin/workspaces`}>
                      <span>List workspaces</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        <Collapsible asChild defaultOpen={isShowUser} className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Settings">
                <UsersIcon />
                <span>Users</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link href={`/admin/users`}>
                      <span>List users</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Settings">
            <Settings2Icon />
            <Link href={`/admin/configuration`}>
              <span>Configurations</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>

        {/* {items.map((item) => (
          <Collapsible
            key={item.title}
            asChild
            defaultOpen={item.isActive}
            disabled={item.isDisabled}
          >
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={item.title}>
                <a
                  href={item.url}
                  className={cn(item.isDisabled && "pointer-events-none opacity-20")}
                >
                  <item.icon />
                  <span>{item.title}</span>
                </a>
              </SidebarMenuButton>
              {item.items?.length ? (
                <>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuAction
                      className={cn(
                        "data-[state=open]:rotate-90",
                        item.isDisabled && "pointer-events-none opacity-20",
                      )}
                    >
                      <ChevronRightIcon />
                      <span className="sr-only">Toggle</span>
                    </SidebarMenuAction>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items?.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton
                            asChild
                            className={cn(subItem.isDisabled && "pointer-events-none opacity-20")}
                          >
                            <a href={subItem.url}>
                              <span>{subItem.title}</span>
                            </a>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </>
              ) : null}
            </SidebarMenuItem>
          </Collapsible>
        ))} */}
      </SidebarMenu>
    </SidebarGroup>
  );
}
