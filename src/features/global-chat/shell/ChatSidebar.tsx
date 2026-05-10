"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  ClockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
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
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { ChatSidebarBranding } from "./ChatSidebarBranding";
import { NavUser } from "@/components/nav-user";
import { useAutoSessionFlags } from "../lib/use-auto-session-flags";
import type { SessionMeta } from "../chat-types";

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
  const [searchQuery, setSearchQuery] = useState("");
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
    <Sidebar variant="inset" collapsible="offcanvas">
      <SidebarHeader>
        <ChatSidebarBranding />
        <div className="px-2 space-y-2">
          <div className="relative">
            <SearchIcon className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <SidebarInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats"
              className="h-8 pl-7 text-xs"
            />
          </div>
          <SidebarMenuButton onClick={onNew} className="justify-start gap-2">
            <PlusIcon className="h-4 w-4" />
            <span>New Chat</span>
          </SidebarMenuButton>
          <SidebarMenu className="gap-0">
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Agents">
                <Link href="/agents">
                  <BotIcon className="h-4 w-4" />
                  <span>Agents</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Schedules">
                <Link href="/schedules">
                  <CalendarIcon className="h-4 w-4" />
                  <span>Schedules</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Knowledge Bases">
                <Link href="/knowledge/principles">
                  <BookOpenIcon className="h-4 w-4" />
                  <span>Knowledge Bases</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {pinned.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>📌 Pinned</SidebarGroupLabel>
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
          </SidebarGroup>
        )}
        <SidebarGroup>
          <SidebarGroupLabel>Recents</SidebarGroupLabel>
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
        tooltip={session.title}
        className="pr-8"
      >
        <span className="inline-flex w-3 items-center justify-center shrink-0">
          {isUnreadAuto ? (
            <span
              className="size-1.5 rounded-full bg-blue-500"
              title="Tự động · chưa đọc"
              aria-label="Auto-generated, unread"
            />
          ) : isAuto ? (
            <ClockIcon
              className="size-3 text-muted-foreground"
              aria-label="Auto-generated"
            />
          ) : null}
        </span>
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
