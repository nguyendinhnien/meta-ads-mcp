"use client";

import {
  BookOpenIcon,
  ChevronLeftCircleIcon,
  ChevronRightIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import LoadingIndicator from "@/components/custom/loading-indicator";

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
  const isInKnowledge = pathname.startsWith("/knowledge");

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
      <SidebarGroupLabel>Knowledge Management</SidebarGroupLabel>

      <SidebarMenu>
        <Collapsible
          asChild
          defaultOpen={isInKnowledge}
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
                      <span>Nguyên tắc</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/knowledge/apps")}
                  >
                    <Link href={`/knowledge/apps`}>
                      <span>Apps</span> <LoadingIndicator />
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={pathname.startsWith("/knowledge/metrics")}
                  >
                    <Link href={`/knowledge/metrics`}>
                      <span>Metrics</span> <LoadingIndicator />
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
