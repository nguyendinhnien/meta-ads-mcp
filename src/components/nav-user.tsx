"use client";

import {
  BadgeCheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  LogOutIcon,
  SettingsIcon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEffect, useState, memo } from "react";

import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useKeys } from "@/providers/keys-provider";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
/* interface UserProps {
  user: {
    name: string;
    email: string;
    avatar: string;
  };
} */

interface NavUserProps {
  compact?: boolean;
}

function initialsOf(name: string): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

// eslint-disable-next-line react/display-name
const NavUser = memo(({ compact = false }: NavUserProps) => {
  const { signOut } = useApiAuthentication();
  const { isMobile } = useSidebar();
  const { keys } = useKeys();
  const router = useRouter();

  // const searchParams = useSearchParams();

  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? ""; */
  // const workspaceCode = '';
  // const adAccountId = '';

  // Set initial state
  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return <></>;

  const userInfo = keys.userInfo;

  if (!userInfo) return null;

  const handleSignOut = () => {
    signOut();
    router.push("/login");
  };
  const handleGoToWorkspaces = () => {
    router.push("/admin/workspaces");
  };
  return (
    <SidebarMenu className="animate-inX fade-inX duration-500">
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            {compact ? (
              <SidebarMenuButton className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
                <Avatar className="h-6 w-6 rounded-full">
                  <AvatarImage src={userInfo.avatar || "/apple-icon-60x60.png"} alt={userInfo.username} />
                  <AvatarFallback className="rounded-full text-[10px] font-semibold">
                    {initialsOf(userInfo.username)}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-xs flex-1">{userInfo.username}</span>
                <ChevronDownIcon className="ml-auto size-3 opacity-60" />
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={userInfo.avatar || "/apple-icon-60x60.png"} alt={userInfo.username} />
                  <AvatarFallback className="rounded-lg">A</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{userInfo.username}</span>
                  <span className="truncate text-xs">{userInfo.email}</span>
                </div>
                <ChevronsUpDownIcon className="ml-auto size-4" />
              </SidebarMenuButton>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={userInfo.avatar || "/apple-icon-60x60.png"} alt={userInfo.username} />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{userInfo.username}</span>
                  <span className="truncate text-xs">{userInfo.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* <DropdownMenuGroup>
              <DropdownMenuItem>
                <Sparkles />
                Upgrade to Pro
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator /> */}
            <DropdownMenuGroup>
              {/* <DropdownMenuItem disabled>
                <BadgeCheckIcon />
                Account
              </DropdownMenuItem> */}
              <DropdownMenuItem>
                <Link
                  href={`/profile/configuration`}
                  className="flex flex-nowrap items-center gap-2"
                >
                  <SettingsIcon /> <span>Profile & Configuration</span>
                </Link>
              </DropdownMenuItem>
              {userInfo.permission?.admin == 1 && (
                <DropdownMenuItem onClick={() => handleGoToWorkspaces()}>
                  <BadgeCheckIcon />
                  Admin Panel
                </DropdownMenuItem>
              )}
              {/* <DropdownMenuItem>
                <CreditCard />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Bell />
                Notifications
              </DropdownMenuItem> */}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => handleSignOut()}>
              <LogOutIcon />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
});
export { NavUser };
