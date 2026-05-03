"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon, BookOpenIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import TeamSwitcher from "@/components/team-switcher";
import { AccountSelector } from "@/components/custom/account-selector";
import { NavUser } from "@/components/nav-user";
import type { SessionMeta } from "../chat-types";

interface Props {
  sessions: SessionMeta[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function ChatSidebar({ sessions, activeId, onSelect, onNew, onDelete }: Props) {
  const searchParams = useSearchParams();
  const workspaceCode = searchParams.get("workspaceCode") ?? "";
  const adAccountId = searchParams.get("adAccountId") ?? "";
  const toolsHref = `/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`;

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <TeamSwitcher />
        <AccountSelector />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <div className="px-2 space-y-2">
            <div className="relative">
              <SearchIcon className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <SidebarInput
                disabled
                placeholder="Search (v1.1)"
                className="h-8 pl-7 text-xs"
              />
            </div>
            <SidebarMenuButton onClick={onNew} className="justify-start gap-2">
              <PlusIcon className="h-4 w-4" />
              <span>New Chat</span>
            </SidebarMenuButton>
          </div>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarMenu>
            {sessions.map((s) => (
              <SidebarMenuItem key={s.id}>
                <SidebarMenuButton
                  onClick={() => onSelect(s.id)}
                  isActive={activeId === s.id}
                  tooltip={s.title}
                >
                  <span className="truncate">{s.title}</span>
                </SidebarMenuButton>
                <SidebarMenuAction
                  aria-label={`Delete ${s.title}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (window.confirm(`Delete chat "${s.title}"?`)) {
                      onDelete(s.id);
                    }
                  }}
                  showOnHover
                >
                  <Trash2Icon className="h-3.5 w-3.5" />
                </SidebarMenuAction>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Back to Tools">
              <Link href={toolsHref}>
                <ArrowLeftIcon className="h-4 w-4" />
                <span>Back to Tools</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Knowledge Management">
              <Link href="/knowledge/principles">
                <BookOpenIcon className="h-4 w-4" />
                <span>Knowledge Management</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
