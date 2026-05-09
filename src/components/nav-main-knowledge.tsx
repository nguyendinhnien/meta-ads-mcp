"use client";

import {
  BookOpenIcon,
  ChevronLeftCircleIcon,
  ChevronRightIcon,
  LibraryIcon,
} from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import LoadingIndicator from "@/components/custom/loading-indicator";
import { Badge } from "@/components/ui/badge";
import { useKnowledgeCounts } from "@/lib/hooks/use-knowledge-counts";
import { VI_LABELS } from "@/components/layout/pages/knowledge-sidebar/strings";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export function NavMainKnowledge() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isInKnowledge = pathname.startsWith("/knowledge");
  const workspaceCode = searchParams?.get("workspaceCode") ?? "";
  const adAccountId = searchParams?.get("adAccountId") ?? "";
  const chatHref = `/chat?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`;

  const counts = useKnowledgeCounts();
  const showPrinciplesPending =
    counts.isApprover && counts.principlesPending > 0;
  const showAppsScoped =
    counts.scopedAppNamesSize > 0 &&
    counts.scopedAppNamesSize < counts.appsActive;
  const isInWiki = pathname.startsWith("/knowledge/mcp-tools");
  const isInTriThuc = isInKnowledge && !isInWiki;

  return (
    <SidebarGroup>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Back to UA Companion" asChild>
            <Link href={chatHref}>
              <ChevronLeftCircleIcon />
              <span>Back to UA Companion</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
      <SidebarGroupLabel>Knowledge Management</SidebarGroupLabel>

      <SidebarMenu>
        <Collapsible
          asChild
          defaultOpen={isInTriThuc}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Tri thức">
                <BookOpenIcon />
                <span>Tri thức</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/knowledge/principles")}
                  >
                    <Link href={`/knowledge/principles`}>
                      <span>Nguyên tắc</span>
                      {counts.principlesActive > 0 && (
                        <Badge
                          variant="secondary"
                          className="ml-auto text-xs"
                        >
                          {counts.principlesActive}
                        </Badge>
                      )}
                      {showPrinciplesPending && (
                        <Badge variant="secondary" className="text-xs">
                          {counts.principlesPending} {VI_LABELS.badge_pending}
                        </Badge>
                      )}
                      <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/knowledge/apps")}
                  >
                    <Link href={`/knowledge/apps`}>
                      <span>Apps</span>
                      {counts.appsActive > 0 && (
                        <Badge
                          variant="secondary"
                          className="ml-auto text-xs"
                        >
                          {counts.appsActive}
                        </Badge>
                      )}
                      {showAppsScoped && (
                        <Badge variant="secondary" className="text-xs">
                          {counts.scopedAppNamesSize} {VI_LABELS.badge_my_apps}
                        </Badge>
                      )}
                      <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/knowledge/metrics")}
                  >
                    <Link href={`/knowledge/metrics`}>
                      <span>Metrics</span>
                      {counts.metricsTotal > 0 && (
                        <Badge
                          variant="secondary"
                          className="ml-auto text-xs"
                        >
                          {counts.metricsTotal}
                        </Badge>
                      )}
                      <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        <Collapsible
          asChild
          defaultOpen={isInWiki}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton tooltip="Wiki">
                <LibraryIcon />
                <span>Wiki</span>
                <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/knowledge/mcp-tools")}
                  >
                    <Link href={`/knowledge/mcp-tools`}>
                      <span>MCP Tools</span>
                      <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    </SidebarGroup>
  );
}
