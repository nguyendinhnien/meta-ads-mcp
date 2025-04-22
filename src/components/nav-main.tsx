"use client";

import { Settings2, ChevronRightIcon, type LucideIcon, Settings2Icon } from "lucide-react";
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
import { GoogleAdsIcon, FacebookIcon, TrackingIcon } from "@/components/custom/icons";
import { RunQueue } from "@/components/layout/pages/queue/run-queue";
import { cn } from "@/lib/utils";

export function NavMain() {
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  // get current url path, if contains /fb/apps or /fb/pages then show the sidebar
  const isShowSetting =
    window.location.pathname.includes("/fb/apps") || window.location.pathname.includes("/fb/pages");
  const isShowFb =
    window.location.pathname.includes("/fb/campaign-creator") ||
    window.location.pathname.includes("/fb/campaigns") ||
    window.location.pathname.includes("/fb/campaign-manage") ||
    window.location.pathname.includes("/fb/queue") ||
    window.location.pathname.includes("/fb/asset-library") ||
    window.location.pathname.includes("/fb/configuration");
  const isShowRule =
    window.location.pathname.includes("/campaign-rules");

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        <Collapsible asChild defaultOpen={isShowFb} disabled={false} className="group/collapsible">
          <SidebarMenuItem>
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
                      href={`/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                    >
                      <span>Campaigns</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link
                      href={`/fb/campaign-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                    >
                      <span>Campaign Creator</span>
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
        <Collapsible asChild defaultOpen={isShowRule} disabled={false} className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Campaign Rules">
                <Settings2Icon />
                <span>Campaign Rules</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/campaign-rules/queue-actions?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      >
                        <span>Queue Actions</span>
                      </Link>
                    </div>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/campaign-rules/rules?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      >
                        <span>Rules</span>
                      </Link>
                    </div>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/campaign-rules/histories?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      >
                        <span>Histories</span>
                      </Link>
                    </div>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild>
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/campaign-rules/fake/metrics?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        >
                          <span>Fake Metrics</span>
                        </Link>
                      </div>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}
                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild>
                      <Link
                        href={`/campaign-rules/fake/campaigns?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      >
                        <span>Fake Campaigns</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}
              </SidebarMenuSub>

            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        <Collapsible asChild defaultOpen={true} className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleContent>
              <SidebarMenuButton asChild>
                <Link
                  href={`/tracking?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}>
                  <TrackingIcon />
                  <span>Tracking</span>
                </Link>
              </SidebarMenuButton>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        <Collapsible asChild defaultOpen={false} disabled={true} className="group/collapsible">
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
        <Collapsible asChild defaultOpen={isShowSetting} className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Settings">
                <Settings2 />
                <span>Settings</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link
                      href={`/fb/apps?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                    >
                      <span>Apps</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild>
                    <Link
                      href={`/fb/pages?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                    >
                      <span>Pages</span>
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
