"use client";

import {
  Building2Icon,
  Settings2Icon,
  UsersIcon,
  ChevronRightIcon,
  type LucideIcon,
  ChevronLeftCircleIcon,
  ScaleIcon,
} from "lucide-react";
import { useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import LoadingIndicator from "@/components/custom/loading-indicator";
import { FeaturesConst } from "@/constants/build-config";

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
  // const searchParams = useSearchParams();
  // const params = new URLSearchParams(searchParams.toString());
  const pathname = usePathname();

  // get current url path, if contains /fb/apps or /fb/pages then show the sidebar
  const isShowUser = pathname.includes("/admin/users");
  const isShowWorkspace = pathname.includes("/admin/workspaces");
  const isShowPrinciples = pathname.includes("/admin/principles");

  return (
    <SidebarGroup>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Back to Workspace" asChild>
            <Link href={`/`}>
              <ChevronLeftCircleIcon />
              <span>Back to workspace</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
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
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/workspaces")}>
                    <Link href={`/admin/workspaces`}>
                      <span>List workspaces</span> <LoadingIndicator />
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
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/users")}>
                    <Link href={`/admin/users`}>
                      <span>List users</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        <Collapsible asChild defaultOpen={isShowPrinciples} className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Governance">
                <ScaleIcon />
                <span>Governance</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/principles")}>
                    <Link href={`/admin/principles`}>
                      <span>Nguyên tắc</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        <Collapsible asChild
          // open={openTabs.includes(TABS.SETTINGS)}
          // onOpenChange={open => handleOpenTab(TABS.SETTINGS)}
          className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Settings">
                <Settings2Icon />
                <span>Data</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {/* <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/configuration")}>
                    <Link
                      href={`/fb/configuration?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Configurations</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem> */}
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/apps")}>
                    <Link
                      href={`/admin/apps`}
                    >
                      <span>Apps</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/pages")}>
                    <Link
                      href={`/admin/pages`}
                    >
                      <span>Pages</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/ad-accounts")}>
                    <Link
                      href={`/admin/ad-accounts`}
                    >
                      <span>Ad Accounts</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/games")}>
                    <Link
                      href={`/admin/games`}
                    >
                      <span>Games</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/settings/prompts")}>
                    <Link
                      href={`/admin/settings/prompts`}
                    >
                      <span>Prompts</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                {FeaturesConst.adminExport && <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/export-data")}>
                    <Link
                      href={`/admin/export-data`}
                    >
                      <span>Export</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        <Collapsible asChild
          // open={openTabs.includes(TABS.SETTINGS)}
          // onOpenChange={open => handleOpenTab(TABS.SETTINGS)}
          className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Settings">
                <Settings2Icon />
                <span>Settings</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/settings/general")}>
                    <Link
                      href={`/admin/settings/general`}
                    // className="pointer-events-none opacity-20"
                    >
                      <span>General</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/admin/settings/limits")}>
                    <Link
                      href={`/admin/settings/limits`}
                    >
                      <span>Config Rule / Limits</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>

                {/* <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link
                      href={`/admin/settings/optimizer`}
                    >
                      <span>Optimizer</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem> */}


              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        {/* <SidebarMenuItem>
          <SidebarMenuButton tooltip="Settings" disabled>
            <Settings2Icon />
            <Link href={`/admin/configuration`}>
              <span>Configurations</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem> */}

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
