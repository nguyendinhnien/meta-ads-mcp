"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  ChevronDownIcon,
  ClockIcon,
  LayoutDashboardIcon,
  MessageCircleIcon,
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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

function PreviewBadge() {
  return (
    <span className="shrink-0 text-[10px] font-normal uppercase leading-4 tracking-wide text-muted-foreground/45">
      Preview
    </span>
  );
}

const sidebarSectionLabelClass =
  "flex h-7 items-center px-2 text-sm font-normal text-muted-foreground/70";
const sidebarGroupToggleClass =
  "grid h-8 w-full min-w-0 grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden whitespace-nowrap rounded-md pl-2 pr-1 text-sm text-muted-foreground outline-hidden ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2";
const sidebarNavButtonClass = "h-9 justify-start gap-3 pl-2 pr-1 text-[15px]";
const sidebarNavIconClass = "size-4 shrink-0";
const sidebarGroupChevronClass = "size-3.5 shrink-0 transition-transform";
const sidebarGroupLabelClass = "min-w-0 flex-1 truncate text-left";
const sidebarMenuLabelClass = "min-w-0 flex-1 truncate text-left";
const sidebarSectionInsetClass = "pl-3 pr-1";
const sidebarContentGroupClass = "py-1 pl-3 pr-1";
const SIDEBAR_WIDTH_STORAGE_KEY = "ua-companion-sidebar-width-v2";
const SIDEBAR_DEFAULT_WIDTH = 320;
const SIDEBAR_MIN_WIDTH = 280;
const SIDEBAR_MAX_WIDTH = 460;

function clampSidebarWidth(width: number) {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width));
}

function setSidebarWrapperWidth(width: number) {
  const wrapper = document.querySelector<HTMLElement>('[data-slot="sidebar-wrapper"]');
  wrapper?.style.setProperty("--sidebar-width", `${width}px`);
}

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
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [automationOpen, setAutomationOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH);
  const [isDividerDragging, setIsDividerDragging] = useState(false);
  const autoFlags = useAutoSessionFlags();
  const handleSelect = (id: string) => {
    if (autoFlags.unreadAutoIds.has(id)) autoFlags.markRead(id);
    onSelect(id);
  };

  useEffect(() => {
    const stored = window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!stored) {
      setSidebarWrapperWidth(SIDEBAR_DEFAULT_WIDTH);
      return;
    }
    const parsed = Number(stored);
    if (Number.isFinite(parsed)) {
      const nextWidth = clampSidebarWidth(parsed);
      setSidebarWidth(nextWidth);
      setSidebarWrapperWidth(nextWidth);
    }
  }, []);

  useEffect(() => {
    setSidebarWrapperWidth(sidebarWidth);
  }, [sidebarWidth]);

  const handleSidebarDividerPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = sidebarWidth;
    const previousCursor = document.body.style.cursor;
    const previousUserSelect = document.body.style.userSelect;

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    setIsDividerDragging(true);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const nextWidth = clampSidebarWidth(startWidth + moveEvent.clientX - startX);
      setSidebarWrapperWidth(nextWidth);
      setSidebarWidth(nextWidth);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      const nextWidth = clampSidebarWidth(startWidth + upEvent.clientX - startX);
      setSidebarWrapperWidth(nextWidth);
      setSidebarWidth(nextWidth);
      window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(nextWidth));
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousUserSelect;
      setIsDividerDragging(false);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const pinned = sessions
    .filter((s) => s.isPinned)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const recents = sessions
    .filter((s) => !s.isPinned)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <>
    <Sidebar
      variant="inset"
      collapsible="offcanvas"
    >
      <SidebarHeader className="gap-3 px-0 pb-2 pt-4">
        <ChatSidebarBranding />
        <div className={cn("space-y-1", sidebarSectionInsetClass)}>
          <p className={sidebarSectionLabelClass}>
            Workspace
          </p>
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                tooltip="Smart Dashboard"
                className={cn(
                  sidebarNavButtonClass,
                  pathname.startsWith("/v2/smart-dashboard") && "bg-primary/10 text-primary font-semibold",
                )}
                isActive={pathname.startsWith("/v2/smart-dashboard")}
              >
                <Link href="/v2/smart-dashboard">
                  <LayoutDashboardIcon className={sidebarNavIconClass} />
                  <span className={sidebarMenuLabelClass}>Smart Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <button
            type="button"
            aria-label="Automation Preview"
            onClick={() => setAutomationOpen((v) => !v)}
            className={sidebarGroupToggleClass}
          >
            <ChevronDownIcon className={cn(sidebarGroupChevronClass, !automationOpen && "-rotate-90")} />
            <span className={sidebarGroupLabelClass}>Automation</span>
            <PreviewBadge />
          </button>
          {automationOpen && (
            <SidebarMenu className="gap-0.5 mt-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip="Agents"
                  className={cn(sidebarNavButtonClass, pathname.startsWith("/v2/agents") && "bg-primary/10 text-primary font-semibold")}
                  isActive={pathname.startsWith("/v2/agents")}
                >
                  <Link href="/v2/agents">
                    <BotIcon className={sidebarNavIconClass} />
                    <span className={sidebarMenuLabelClass}>Agents</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip="Schedules"
                  className={cn(sidebarNavButtonClass, pathname.startsWith("/v2/schedules") && "bg-primary/10 text-primary font-semibold")}
                  isActive={pathname.startsWith("/v2/schedules")}
                >
                  <Link href="/v2/schedules">
                    <CalendarIcon className={sidebarNavIconClass} />
                    <span className={sidebarMenuLabelClass}>Schedules</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          )}
          <div>
            <button
              type="button"
              aria-label="Data & Knowledge Preview"
              onClick={() => setDataOpen((v) => !v)}
              className={sidebarGroupToggleClass}
            >
              <ChevronDownIcon className={cn(sidebarGroupChevronClass, !dataOpen && "-rotate-90")} />
              <span className={sidebarGroupLabelClass}>Data & Knowledge</span>
              <PreviewBadge />
            </button>
            {dataOpen && (
              <SidebarMenu className="gap-0.5 mt-0.5">
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Knowledge Bases" className={sidebarNavButtonClass}>
                    <Link href="/knowledge/principles">
                      <BookOpenIcon className={sidebarNavIconClass} />
                      <span className={sidebarMenuLabelClass}>Knowledge Bases</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setSkillsOpen(true)} tooltip="Skill Management" className={sidebarNavButtonClass}>
                    <LibraryIcon className={sidebarNavIconClass} />
                    <span className={sidebarMenuLabelClass}>Skill Management</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            )}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className={sidebarContentGroupClass}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className={sidebarSectionLabelClass}>
              Chats
            </p>
          </div>
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton onClick={onNew} className={cn(sidebarNavButtonClass, "font-medium")}>
                <SquarePenIcon className={sidebarNavIconClass} />
                <span className={sidebarMenuLabelClass}>New Chat</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => setChatSearchOpen(true)}
                className={sidebarNavButtonClass}
              >
                <SearchIcon className={sidebarNavIconClass} />
                <span className={sidebarMenuLabelClass}>Search chats</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        {pinned.length > 0 && (
          <SidebarGroup className={sidebarContentGroupClass}>
            <button
              type="button"
              onClick={() => setPinnedOpen((v) => !v)}
              className={sidebarGroupToggleClass}
            >
              <ChevronDownIcon className={cn(sidebarGroupChevronClass, !pinnedOpen && "-rotate-90")} />
              <span className={sidebarGroupLabelClass}>Pinned</span>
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
        <SidebarGroup className={sidebarContentGroupClass}>
          <button
            type="button"
            onClick={() => setRecentsOpen((v) => !v)}
            className={sidebarGroupToggleClass}
          >
            <ChevronDownIcon className={cn(sidebarGroupChevronClass, !recentsOpen && "-rotate-90")} />
            <span className={sidebarGroupLabelClass}>Recents</span>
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
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <NavUser compact />
      </SidebarFooter>
      <button
        type="button"
        aria-label="Move sidebar divider"
        title="Drag left or right to move the sidebar divider"
        onDoubleClick={() => {
          setSidebarWidth(SIDEBAR_DEFAULT_WIDTH);
          setSidebarWrapperWidth(SIDEBAR_DEFAULT_WIDTH);
          window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(SIDEBAR_DEFAULT_WIDTH));
        }}
        onPointerDown={handleSidebarDividerPointerDown}
        className={cn(
          "absolute inset-y-0 -right-1 z-30 hidden w-2 cursor-col-resize touch-none select-none md:block",
          "before:absolute before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2 before:bg-sidebar-border/40",
          "after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 after:bg-transparent hover:after:bg-sidebar-ring/30",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          isDividerDragging && "after:bg-sidebar-ring/40",
        )}
      />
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
    <ChatSearchDialog
      open={chatSearchOpen}
      onOpenChange={setChatSearchOpen}
      sessions={sessions}
      onSelect={handleSelect}
      autoSessionIds={autoFlags.autoSessionIds}
      unreadAutoIds={autoFlags.unreadAutoIds}
    />
    </>
  );
}

function ChatSearchDialog({
  open,
  onOpenChange,
  sessions,
  onSelect,
  autoSessionIds,
  unreadAutoIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessions: SessionMeta[];
  onSelect: (id: string) => void;
  autoSessionIds: Set<string>;
  unreadAutoIds: Set<string>;
}) {
  const sorted = [...sessions].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Search chats</DialogTitle>
        </DialogHeader>
        <Command className="rounded-none">
          <CommandInput placeholder="Search chats..." />
          <CommandList className="max-h-[420px]">
            <CommandEmpty>No chats found.</CommandEmpty>
            <CommandGroup heading="Chats">
              {sorted.map((session) => (
                <CommandItem
                  key={session.id}
                  value={`${session.title} ${session.id}`}
                  onSelect={() => {
                    onSelect(session.id);
                    onOpenChange(false);
                  }}
                  className="gap-3 py-2.5"
                >
                  {unreadAutoIds.has(session.id) ? (
                    <span className="size-1.5 rounded-full bg-blue-500" aria-label="Auto-generated, unread" />
                  ) : autoSessionIds.has(session.id) ? (
                    <ClockIcon className="size-3.5 text-muted-foreground" aria-label="Auto-generated" />
                  ) : (
                    <SearchIcon className="size-3.5 text-muted-foreground" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{session.title}</span>
                  {session.isPinned && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      Pinned
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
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
        className="h-8 justify-start gap-3 pl-2 pr-6 text-[15px]"
      >
        <span className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">
          {isUnreadAuto ? (
            <span className="size-1.5 rounded-full bg-blue-500" title="Tự động · chưa đọc" aria-label="Auto-generated, unread" />
          ) : isAuto ? (
            <ClockIcon className="size-3.5" aria-label="Auto-generated" />
          ) : (
            <MessageCircleIcon className="size-4" aria-hidden="true" />
          )}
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
          <span className="relative min-w-0 flex-1 overflow-hidden whitespace-nowrap">
            <span className="block truncate pr-1">{session.title}</span>
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l to-transparent",
                isActive
                  ? "from-sidebar-accent via-sidebar-accent/90"
                  : "from-sidebar via-sidebar/90 group-hover/item:from-sidebar-accent group-hover/item:via-sidebar-accent/90",
              )}
            />
          </span>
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
                "absolute right-0 top-1/2 -translate-y-1/2 inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-opacity",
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
