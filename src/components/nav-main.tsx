"use client";

import LoadingIndicator from "@/components/custom/loading-indicator";
import { BarChart3Icon, BotIcon, ChevronRightIcon, HandCoinsIcon, Settings2Icon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";


import { FacebookIcon, GoogleAdsIcon, TrackingIcon } from "@/components/custom/icons";
import { RunQueue } from "@/components/layout/pages/queue/run-queue";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem
} from "@/components/ui/sidebar";
import { FeaturesConst } from "@/constants/build-config";
import { UserConfig } from "@/lib/types";

function loadTabs() {
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem("key_sidebar_open_tabs");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }
  return [];
}

const TABS = {
  FACEBOOK: "facebook",
  RULES: "rules",
  TRACKING: "tracking",
  SETTINGS: "settings",
  GOOGLE: "google",
  BUDGET_MANAGE: "budget-manage",
  MACHINE: "machine",
  DASHBOARD: "dashboard",
};
const SUB_TABS = {
  CREATORS: "creators",
};

function getActiveSubTab(path: string) {
  if (path.includes("-creator")) return SUB_TABS.CREATORS;
  return "";
}

function getActiveTab(path: string) {
  if (
    path.includes("/fb/campaigns") ||
    path.includes("/fb/campaign-manage") ||
    path.includes("/fb/queue") ||
    path.includes("/fb/approval-workflow") ||
    path.includes("/fb/asset-library") ||
    path.includes("/fb/activities") ||
    path.includes("/fb/users") ||
    path.includes("/fb/adset-creator") ||
    path.includes("/fb/ad-creator") ||
    path.includes("/fb/campaign-creator")
  ) return TABS.FACEBOOK;
  if (
    path.includes("/gg/")
  ) return TABS.GOOGLE;
  if (path.includes("/campaign-rules")) return TABS.RULES;
  if (path.includes("/fb/configuration") || path.includes("/fb/apps") || path.includes("/fb/pages")) return TABS.SETTINGS;
  if (path.startsWith("/machine")) return TABS.MACHINE;
  if (path.startsWith("/tracking") || path.includes("/tracking/fb-tracking") || path.includes("/tracking/creative-tracking")) return TABS.TRACKING;
  if (path.startsWith("/budget-manage") || path.includes("/budget-manage")) return TABS.BUDGET_MANAGE;
  if (path.startsWith("/dashboard")) return TABS.DASHBOARD;
  return "";
}

export const NavMain = ({ userInfo }: { userInfo?: UserConfig }) => {
  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const pathname = usePathname();
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [openSubTabs, setOpenSubTabs] = useState<string[]>([]);
  const [accountType, setAccountType] = useState<string>(TABS.FACEBOOK);

  useEffect(() => {
    const tab = getActiveTab(pathname);
    if (tab && !openTabs.includes(tab)) {
      setOpenTabs(prev => [...prev, tab]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (adAccountId.length === 10) {
      setAccountType(TABS.GOOGLE);
    } else {
      setAccountType(TABS.FACEBOOK);
    }
  }, [adAccountId]);

  const handleOpenTab = (tab: string) => {
    setOpenTabs(prev =>
      prev.includes(tab) ? prev.filter(t => t !== tab) : [...prev, tab]
    );
  };
  const handleOpenSubTab = (tab: string) => {
    setOpenSubTabs(prev =>
      prev.includes(tab) ? prev.filter(t => t !== tab) : [...prev, tab]
    );
  };

  const role = userInfo?.workspaces?.find((w) => w.workspaceCode == workspaceCode)?.role ?? "";
  const allowManageUsers = (userInfo && userInfo?.permission?.admin > 0) || role == "approverL1" || role == "approverL2";

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>

        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            tooltip="UA Companion"
            isActive={pathname.startsWith("/chat")}
          >
            <Link href={`/chat?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}>
              <SparklesIcon />
              <span>UA Companion</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>

        {accountType === TABS.FACEBOOK && <Collapsible asChild
          open={openTabs.includes(TABS.FACEBOOK)}
          onOpenChange={open => handleOpenTab(TABS.FACEBOOK)}
          className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Facebook Ad">
                <FacebookIcon />
                <span>Facebook Ad</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub className="mr-0">
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/fb/approval-workflow")}
                  >
                    <Link
                      href={`/fb/approval-workflow?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Approval Workflow</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/campaigns")}>
                    <Link
                      href={`/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Campaigns</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>

                {/* <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/campaign-creator")}>
                    <Link
                      href={`/fb/campaign-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Campaign Creator</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem> */}

                <Collapsible asChild
                  open={openSubTabs.includes(SUB_TABS.CREATORS)}
                  onOpenChange={open => handleOpenSubTab(SUB_TABS.CREATORS)}
                  className="group/collapsible">
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton tooltip="Creators">
                        <span>Creators</span>
                        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub className="mr-0">

                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/campaign-creator")}>
                            <Link
                              href={`/fb/campaign-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                              className="flex flex-nowrap gap-2"
                            >
                              <span>Campaign</span> <LoadingIndicator />
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/adset-creator")}>
                            <Link
                              href={`/fb/adset-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                              className="flex flex-nowrap gap-2"
                            >
                              <span>Ad Set</span> <LoadingIndicator />
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/ad-creator")}>
                            <Link
                              href={`/fb/ad-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                              className="flex flex-nowrap gap-2"
                            >
                              <span>Ad</span> <LoadingIndicator />
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>

                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>


                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/asset-library")}>
                    <Link
                      href={`/fb/asset-library?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Media Library</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>

                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/activities")}>
                    <Link
                      href={`/fb/activities?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Activities</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/queue")}>
                    <div className="flex items-center justify-between gap-2 w-full">
                      <Link
                        href={`/fb/queue?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2  w-full"
                      >
                        <span>Queue</span> <LoadingIndicator />
                      </Link>
                      <RunQueue workspaceCode={workspaceCode} />
                      <LoadingIndicator />
                    </div>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                {FeaturesConst.workspaceUsers && allowManageUsers && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/users")}>
                      <Link
                        href={`/fb/users?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Users</span> <LoadingIndicator />
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}

              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>}

        {accountType === TABS.FACEBOOK && <Collapsible asChild
          open={openTabs.includes(TABS.RULES)}
          onOpenChange={open => handleOpenTab(TABS.RULES)}
          className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Campaign Rules">
                <Settings2Icon />
                <span>FB Campaign Rules</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/campaigns")}>
                      <Link
                        href={`/campaign-rules/campaigns?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Campaigns</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/queue-actions")}>
                    <Link
                      href={`/campaign-rules/queue-actions?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Queue Actions</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/rules")}>
                    <Link
                      href={`/campaign-rules/rules?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Rules</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/histories")}>
                    <Link
                      href={`/campaign-rules/histories?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Histories</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/action-executions")}>
                    <Link
                      href={`/campaign-rules/action-executions?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Action Executions</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/metrics")}>
                    <Link
                      href={`/campaign-rules/metrics?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Metrics Aggregation</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/fake/metrics")}>
                      <Link
                        href={`/campaign-rules/fake/metrics?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Fake Metrics</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}
                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/fake/facebook")}>
                      <Link
                        href={`/campaign-rules/fake/facebook?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Fake Facebook</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}
                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith("/campaign-rules/fake/metrics-game")}>
                      <Link
                        href={`/campaign-rules/fake/metrics-game?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Fake Metrics Game</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                )}
              </SidebarMenuSub>

            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>}


        {FeaturesConst.dashboard && (
          <Collapsible
            asChild
            open={openTabs.includes(TABS.DASHBOARD)}
            onOpenChange={() => handleOpenTab(TABS.DASHBOARD)}
            className="group/collapsible"
          >
            <SidebarMenuItem>
              <CollapsibleTrigger asChild>
                <SidebarMenuButton tooltip="Dashboard">
                  <BarChart3Icon />
                  <span>Dashboard</span>
                  <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={pathname.startsWith("/dashboard/overview")}
                    >
                      <Link
                        href={`/dashboard/overview/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Overview</span> <LoadingIndicator />
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={pathname.startsWith("/dashboard/claude-files")}
                    >
                      <Link
                        href={`/dashboard/claude-files?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Claude Files</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={pathname.startsWith("/dashboard/reports")}
                    >
                      <Link
                        href={`/dashboard/reports?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Reports</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={pathname.startsWith("/dashboard/guide")}
                    >
                      <Link
                        href={`/dashboard/guide?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                        className="flex flex-nowrap gap-2"
                      >
                        <span>Guide</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  {allowManageUsers && (
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        asChild
                        isActive={pathname.startsWith("/dashboard/agent-usage")}
                      >
                        <Link href={`/dashboard/agent-usage?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`} className="flex flex-nowrap gap-2">
                          <span>Agent Usage</span>
                        </Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  )}
                </SidebarMenuSub>
              </CollapsibleContent>
            </SidebarMenuItem>
          </Collapsible>
        )}

        {accountType === TABS.FACEBOOK && <Collapsible
          asChild
          open={openTabs.includes(TABS.TRACKING)}
          onOpenChange={() => handleOpenTab(TABS.TRACKING)}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Tracking">
                <TrackingIcon />
                <span>Tracking</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/tracking/fb-tracking")}
                  >
                    <Link
                      href={`/tracking/fb-tracking?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>FB Tracking</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/tracking/creative-tracking")}
                  >
                    <Link
                      href={`/tracking/creative-tracking?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Creative Tracking</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>}

        {accountType === TABS.GOOGLE && <Collapsible asChild
          open={openTabs.includes(TABS.GOOGLE)}
          onOpenChange={open => handleOpenTab(TABS.GOOGLE)}
          className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Google Ad">
                <GoogleAdsIcon />
                <span>Google Ad</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/gg/campaigns")}>
                    <Link
                      href={`/gg/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Campaigns</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/gg/campaign-creator")}>
                    <Link
                      href={`/gg/campaign-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Campaign Creator</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/gg/media-library")}>
                    <Link
                      href={`/gg/media-library/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Media Library</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/gg/queue")}>
                    <Link
                      href={`/gg/queue/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Queue</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>}

        {FeaturesConst.budgetManage && <Collapsible asChild
          open={openTabs.includes(TABS.BUDGET_MANAGE)}
          onOpenChange={() => handleOpenTab(TABS.BUDGET_MANAGE)}
          className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Budget Report">
                <HandCoinsIcon />
                <span>Budget Report</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/budget-manage")}>
                    <Link
                      href={`/budget-manage?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Budget Manage</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        }

        {FeaturesConst.creatorMachine && <Collapsible
          asChild
          open={openTabs.includes(TABS.MACHINE)}
          onOpenChange={() => handleOpenTab(TABS.MACHINE)}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Machine">
                <BotIcon />
                <span>Machine</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/machine/creator")}
                    className="mb-0.5"
                  >
                    <Link
                      href={`/machine/creator?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Creator</span>
                    </Link>
                  </SidebarMenuSubButton>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/machine/session")}
                  >
                    <Link
                      href={`/machine/session?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Session</span>
                    </Link>
                  </SidebarMenuSubButton>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/machine/automation")}
                  >
                    <Link
                      href={`/machine/automation?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Automation</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>}
        {/* <Collapsible asChild
          open={openTabs.includes(TABS.SETTINGS)}
          onOpenChange={open => handleOpenTab(TABS.SETTINGS)}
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
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith("/fb/configuration")}>
                    <Link
                      href={`/fb/configuration?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}
                      className="flex flex-nowrap gap-2"
                    >
                      <span>Configurations</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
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
        </Collapsible> */}
        {/* <div>
          <div className="text-gray-500 text-xs">
            <span>Version 1.0.0</span>
          </div>
        </div> */}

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
