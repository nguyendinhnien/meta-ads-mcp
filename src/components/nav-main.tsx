"use client";

import { Settings2, ChevronRightIcon, type LucideIcon } from "lucide-react";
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

export function NavMain({
  items,
}: {
  items?: {
    title: string;
    url: string;
    icon: LucideIcon;
    isActive?: boolean;
    isDisabled?: boolean;
    items?: {
      title: string;
      url: string;
      isDisabled?: boolean;
    }[];
  }[];
}) {
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        <Collapsible asChild defaultOpen={true} disabled={false} className="group/collapsible">
          <SidebarMenuItem>
            {/* <SidebarMenuButton asChild tooltip="Facebook Ad">
              <a href="/fb/campaigns">
                <FacebookIcon />
                <span>Facebook Ad</span>
              </a>
            </SidebarMenuButton>
            <CollapsibleTrigger asChild>
              <SidebarMenuAction className={cn("data-[state=open]:rotate-90")}>
                <ChevronRightIcon />
                <span className="sr-only">Toggle</span>
              </SidebarMenuAction>
            </CollapsibleTrigger> */}
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Facebook Ad">
                <FacebookIcon />
                <span>Facebook Ad</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link
                      href={`/fb/campaigns?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                    >
                      <span>Campaigns</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/fb/queue?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      >
                        <span>Queue</span>
                      </Link>
                      <RunQueue workspaceCode={workspaceCode} />
                    </div>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/fb/asset-library?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      >
                        <span>Asset Library</span>
                      </Link>
                    </div>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link
                      href={`/fb/configuration?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                    >
                      <span>Configurations</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        <Collapsible asChild defaultOpen={false} disabled={true}>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Google Ad">
              <Link href="#" className={cn("pointer-events-none opacity-20")}>
                <GoogleAdsIcon />
                <span>Google Ads</span>
              </Link>
            </SidebarMenuButton>
            <CollapsibleTrigger asChild>
              <SidebarMenuAction
                className={cn("data-[state=open]:rotate-90", "pointer-events-none opacity-20")}
              >
                <ChevronRightIcon />
                <span className="sr-only">Toggle</span>
              </SidebarMenuAction>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link href="#">
                      <span>Campaigns</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link href="/google/queue">
                      <span>Queue</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild className={cn("pointer-events-none opacity-20")}>
                    <Link href="#">
                      <span>Configurations</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        <Collapsible asChild defaultOpen={false} disabled={true}>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Settings">
              <Link href="#" className={cn("pointer-events-none opacity-20")}>
                <Settings2 />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
            <CollapsibleTrigger asChild>
              <SidebarMenuAction
                className={cn("data-[state=open]:rotate-90", "pointer-events-none opacity-20")}
              >
                <ChevronRightIcon />
                <span className="sr-only">Toggle</span>
              </SidebarMenuAction>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link href="/">
                      <span>General</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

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
