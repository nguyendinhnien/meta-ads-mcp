"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  ChevronDownIcon,
  ClockIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SearchIcon,
  SquarePenIcon,
  Trash2Icon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ChatSidebarBranding } from "./ChatSidebarBranding";
import { NavUser } from "@/components/nav-user";
import { useAutoSessionFlags } from "../lib/use-auto-session-flags";
import { ClaudeFilesSection } from "@/features/dashboard/claude-files/components/claude-files-section";
import type { SessionMeta } from "../chat-types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

interface Props {
  sessions: SessionMeta[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string, pinned: boolean) => void;
  onRename: (id: string, title: string) => void;
}

export function ChatSidebar({
  sessions,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onTogglePin,
  onRename,
}: Props) {
  const pathname = usePathname();
  const {
    selectedWorkspaceCode: workspaceCode,
    selectedAdAccountId: adAccountId,
    workspaceOptions,
    adAccountOptionsByWorkspace,
    setScope,
  } = useV2Scope();
  const navQuery =
    workspaceCode && adAccountId
      ? `?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`
      : "";
  const [searchQuery, setSearchQuery] = useState("");
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [dataOpen, setDataOpen] = useState(true);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const q = searchQuery.trim().toLowerCase();
  const matchesQuery = (s: SessionMeta) =>
    q === "" || s.title.toLowerCase().includes(q);
  const autoFlags = useAutoSessionFlags();
  const handleSelect = (id: string) => {
    if (autoFlags.unreadAutoIds.has(id)) autoFlags.markRead(id);
    onSelect(id);
  };

  const pinned = sessions
    .filter((s) => s.isPinned && matchesQuery(s))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const recents = sessions
    .filter((s) => !s.isPinned && matchesQuery(s))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const showEmptyState = q !== "" && pinned.length === 0 && recents.length === 0;

  return (
    <>
    <Sidebar variant="inset" collapsible="offcanvas">
      <SidebarHeader>
        <ChatSidebarBranding />
        <div className="space-y-1 px-2">
          <Select
            value={workspaceCode || undefined}
            onValueChange={(nextWorkspaceCode) =>
              setScope(nextWorkspaceCode, adAccountOptionsByWorkspace[nextWorkspaceCode]?.[0]?.adAccountId)
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Select workspace" />
            </SelectTrigger>
            <SelectContent>
              {workspaceOptions.map((workspace) => (
                <SelectItem key={workspace.workspaceCode} value={workspace.workspaceCode}>
                  {workspace.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={adAccountId || undefined}
            onValueChange={(nextAdAccountId) => {
              if (!workspaceCode) return;
              setScope(workspaceCode, nextAdAccountId);
            }}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Select ad account" />
            </SelectTrigger>
            <SelectContent>
              {(adAccountOptionsByWorkspace[workspaceCode] ?? []).map((adAccount) => (
                <SelectItem key={adAccount.adAccountId} value={adAccount.adAccountId}>
                  {adAccount.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="px-2 space-y-1">
          <div className="relative">
            <SearchIcon className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <SidebarInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats"
              className="h-9 pl-8 text-sm"
            />
          </div>
          <SidebarMenuButton
            asChild
            tooltip="Smart Dashboard"
            className={cn("justify-start gap-3 font-medium", pathname.startsWith("/v2/smart-dashboard") && "bg-primary/10 text-primary font-semibold")}
            isActive={pathname.startsWith("/v2/smart-dashboard")}
          >
            <Link href={`/v2/smart-dashboard${navQuery}`}>
              <LayoutDashboardIcon className="h-5 w-5" />
              <span>Smart Dashboard</span>
            </Link>
          </SidebarMenuButton>
          <SidebarMenuButton onClick={onNew} className="justify-start gap-3 font-medium">
            <SquarePenIcon className="h-5 w-5" />
            <span>New Chat</span>
          </SidebarMenuButton>
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                tooltip="Agents"
                className={cn("gap-3", pathname.startsWith("/v2/agents") && "bg-primary/10 text-primary font-semibold")}
                isActive={pathname.startsWith("/v2/agents")}
              >
                <Link href={`/v2/agents${navQuery}`}>
                  <BotIcon className="h-5 w-5" />
                  <span>Agents</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                tooltip="Schedules"
                className={cn("gap-3", pathname.startsWith("/v2/schedules") && "bg-primary/10 text-primary font-semibold")}
                isActive={pathname.startsWith("/v2/schedules")}
              >
                <Link href={`/v2/schedules${navQuery}`}>
                  <CalendarIcon className="h-5 w-5" />
                  <span>Schedules</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <div>
            <button
              type="button"
              onClick={() => setDataOpen((v) => !v)}
              className="flex items-center gap-1 h-6 px-0 text-xs font-normal text-muted-foreground/70 hover:text-muted-foreground w-full"
            >
              <ChevronDownIcon className={cn("size-3 shrink-0 transition-transform", !dataOpen && "-rotate-90")} />
              Data
            </button>
            {dataOpen && (
              <SidebarMenu className="gap-0.5 mt-0.5">
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Knowledge Bases" className="gap-3">
                    <Link href="/knowledge/principles">
                      <BookOpenIcon className="h-5 w-5" />
                      <span>Knowledge Bases</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setSkillsOpen(true)} tooltip="Skill Management" className="gap-3">
                    <LibraryIcon className="h-5 w-5" />
                    <span>Skill Management</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            )}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {pinned.length > 0 && (
          <SidebarGroup className="py-1 px-4">
            <button
              type="button"
              onClick={() => setPinnedOpen((v) => !v)}
              className="flex items-center gap-1 h-6 px-0 text-xs font-normal text-muted-foreground/70 hover:text-muted-foreground w-full"
            >
              <ChevronDownIcon className={cn("size-3 shrink-0 transition-transform", !pinnedOpen && "-rotate-90")} />
              📌 Pinned
            </button>
            {pinnedOpen && (
              <SidebarMenu>
                {pinned.map((s) => (
                  <SessionListItem
                    key={s.id}
                    session={s}
                    isActive={activeId === s.id}
                    onSelect={handleSelect}
                    onDelete={onDelete}
                    onTogglePin={onTogglePin}
                    onRename={onRename}
                    isAuto={autoFlags.autoSessionIds.has(s.id)}
                    isUnreadAuto={autoFlags.unreadAutoIds.has(s.id)}
                  />
                ))}
              </SidebarMenu>
            )}
          </SidebarGroup>
        )}
        <SidebarGroup className="py-1 px-4">
          <button
            type="button"
            onClick={() => setRecentsOpen((v) => !v)}
            className="flex items-center gap-1 h-6 px-0 text-xs font-normal text-muted-foreground/70 hover:text-muted-foreground w-full"
          >
            <ChevronDownIcon className={cn("size-3 shrink-0 transition-transform", !recentsOpen && "-rotate-90")} />
            Recents
          </button>
          {recentsOpen && (
            <SidebarMenu>
              {recents.map((s) => (
                <SessionListItem
                  key={s.id}
                  session={s}
                  isActive={activeId === s.id}
                  onSelect={handleSelect}
                  onDelete={onDelete}
                  onTogglePin={onTogglePin}
                  onRename={onRename}
                  isAuto={autoFlags.autoSessionIds.has(s.id)}
                  isUnreadAuto={autoFlags.unreadAutoIds.has(s.id)}
                />
              ))}
            </SidebarMenu>
          )}
        </SidebarGroup>
        {showEmptyState && (
          <div className="px-4 py-3 text-xs text-muted-foreground">
            No chats match &ldquo;{searchQuery.trim()}&rdquo;.
          </div>
        )}
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <NavUser compact />
      </SidebarFooter>
    </Sidebar>

    <Sheet open={skillsOpen} onOpenChange={setSkillsOpen}>
      <SheetContent
        side="right"
        className="w-screen max-w-none p-0 flex flex-col"
        style={{ left: 0, maxWidth: "none" }}
      >
        <SheetHeader className="px-4 py-3 border-b shrink-0">
          <SheetTitle className="text-sm font-medium flex items-center gap-2">
            <LibraryIcon className="size-4" /> Skill Management
          </SheetTitle>
        </SheetHeader>
        <div className="flex-1 min-h-0 overflow-hidden">
          <ClaudeFilesSection />
        </div>
      </SheetContent>
    </Sheet>
    </>
  );
}

interface SessionItemProps {
  session: SessionMeta;
  isActive: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string, pinned: boolean) => void;
  onRename: (id: string, title: string) => void;
  isAuto?: boolean;
  isUnreadAuto?: boolean;
}

function SessionListItem({
  session,
  isActive,
  onSelect,
  onDelete,
  onTogglePin,
  onRename,
  isAuto,
  isUnreadAuto,
}: SessionItemProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draft, setDraft] = useState(session.title);
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isRenaming) setDraft(session.title);
  }, [isRenaming, session.title]);

  useEffect(() => {
    if (isRenaming) {
      const t = setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 0);
      return () => clearTimeout(t);
    }
  }, [isRenaming]);

  const commitRename = () => {
    const next = draft.trim();
    if (next && next !== session.title) {
      onRename(session.id, next);
    }
    setIsRenaming(false);
  };

  const cancelRename = () => {
    setDraft(session.title);
    setIsRenaming(false);
  };

  return (
    <SidebarMenuItem className="group/item relative">
      <SidebarMenuButton
        onClick={() => !isRenaming && onSelect(session.id)}
        isActive={isActive}
        size="sm"
        tooltip={session.title}
        className="text-sm pr-8"
      >
        {isUnreadAuto && (
          <span className="size-1.5 rounded-full bg-blue-500 shrink-0" title="Tự động · chưa đọc" aria-label="Auto-generated, unread" />
        )}
        {isAuto && !isUnreadAuto && (
          <ClockIcon className="size-3 shrink-0 text-muted-foreground" aria-label="Auto-generated" />
        )}
        {isRenaming ? (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitRename();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelRename();
              }
            }}
            onBlur={commitRename}
            onClick={(e) => e.stopPropagation()}
            className="bg-transparent border-b border-primary/40 text-sm w-full focus:outline-none"
          />
        ) : (
          <span className="truncate">{session.title}</span>
        )}
      </SidebarMenuButton>

      {!isRenaming && (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${session.title}`}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "absolute right-1 top-1/2 -translate-y-1/2 inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-opacity",
                "opacity-0 group-hover/item:opacity-100 data-[state=open]:opacity-100",
                menuOpen && "opacity-100",
              )}
            >
              <MoreHorizontalIcon className="size-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={() => setIsRenaming(true)}>
              <PencilIcon className="size-3.5" /> Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onTogglePin(session.id, !session.isPinned)}
            >
              {session.isPinned ? (
                <>
                  <PinOffIcon className="size-3.5" /> Unpin
                </>
              ) : (
                <>
                  <PinIcon className="size-3.5" /> Pin
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                if (window.confirm(`Delete chat "${session.title}"?`)) {
                  onDelete(session.id);
                }
              }}
            >
              <Trash2Icon className="size-3.5" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </SidebarMenuItem>
  );
}
