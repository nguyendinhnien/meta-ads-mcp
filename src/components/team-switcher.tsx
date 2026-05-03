"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { useKeys } from "@/providers/keys-provider";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronsUpDownIcon } from "lucide-react";
import { WorkspaceConfig } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import { toast } from "sonner";
import * as React from "react";

const TeamSwitcher = () => {
  const router = useRouter();

  const { getListWorkspaces } = useApiWorkspace();
  const [activeWorkspace, setActiveWorkspace] = React.useState<WorkspaceConfig | null>(null);
  const [listWorkspace, setListWorkspace] = useState<WorkspaceConfig[]>([]);
  const params = useSearchParams();
  const pathname = usePathname();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */
  const workspaceCode = params.get("workspaceCode") ?? "";
  const { keys, setKeys } = useKeys();

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);


  useEffect(() => {
    const fetchList = async () => {
      const responseData = await getListWorkspaces({ position: "team", limit: 9999 });
      const listWorkspace = responseData?.workspaces
        ? responseData?.workspaces.filter((workspace: WorkspaceConfig) => workspace.isActive)
        : [];

      // sort workspace with name
      listWorkspace.sort((a: WorkspaceConfig, b: WorkspaceConfig) =>
        a.name === b.name ? 0 : a.name < b.name ? -1 : 1,
      );


      setListWorkspace(listWorkspace);
      if (workspaceCode === "") {
        const workspace = listWorkspace[0];
        if (workspace) {
          setActiveWorkspace(workspace);
          setKeys((prevKeys) => ({
            ...prevKeys,
            workspace: workspace,
          }));
          const url = new URL(window.location.href);
          url.searchParams.set("workspaceCode", workspace.workspaceCode);
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No workspace found");
          const url = `/`;
          router.push(url);
        }
      } else {
        const workspace = listWorkspace.find(
          (workspace: WorkspaceConfig) => workspace.workspaceCode === workspaceCode,
        );
        if (workspace) {
          setActiveWorkspace(workspace);
          setKeys((prevKeys) => ({
            ...prevKeys,
            workspace,
          }));
        } else {
          toast.error("No workspace found");
          const url = `/`;
          router.push(url);
        }
      }
    };
    if (inited) {
      setTimeout(() => {
        fetchList();
      }, 1000);
    }
  }, [inited, workspaceCode]);

  const { isMobile } = useSidebar();

  const handleChangeTeam = (workspaceCode: string) => {
    const workspace = listWorkspace.find(
      (workspace: WorkspaceConfig) => workspace.workspaceCode === workspaceCode,
    );
    if (!workspace) return;

    setActiveWorkspace(workspace);

    // set key workspace to local storage
    setKeys((prevKeys) => ({
      ...prevKeys,
      workspace,
    }));

    // Stay on the current page (e.g. /chat, /knowledge, /admin) when switching
    // workspaces — only legacy tool contexts (/fb, /gg, /) hard-redirect home
    // because their adAccountId becomes invalid and they can't auto-recover.
    const inLegacyToolContext =
      !pathname ||
      pathname === "/" ||
      pathname.startsWith("/fb/") ||
      pathname.startsWith("/gg/");
    const url = inLegacyToolContext
      ? `/?workspaceCode=${workspaceCode}`
      : `${pathname}?workspaceCode=${workspaceCode}`;
    document.location.href = url;
    // router.push(url);
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            {activeWorkspace ? (
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <div className="bg-sidebar-primaryX text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Image
                    src="/assets/images/zps_icon_square.png"
                    alt="ZPS"
                    width={32}
                    height={32}
                  ></Image>
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-" : ""}UA-Booster`}</span>
                  <span className="truncate text-xs">{activeWorkspace.name}</span>
                </div>

                {/* <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <activeWorkspace.logo className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {activeWorkspace.name}
                </span>
                <span className="truncate text-xs">{activeWorkspace.plan}</span>
              </div> */}
                <ChevronsUpDownIcon className="ml-auto" />
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Image
                    src="/assets/images/zps_icon_square.png"
                    alt="ZPS"
                    width={32}
                    height={32}
                  ></Image>
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-" : ""}UA-Booster`}</span>
                  <span className="truncate text-xs">Loading...</span>
                </div>
                <ChevronsUpDownIcon className="ml-auto" />
              </SidebarMenuButton>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuLabel className="text-muted-foreground text-xs">
              Workspaces
            </DropdownMenuLabel>
            {listWorkspace.map((workspace, index) => (
              <DropdownMenuItem
                key={workspace.name}
                onClick={() => handleChangeTeam(workspace.workspaceCode)}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center rounded-sm border">
                  <Image
                    src="/assets/images/zps_icon_square.png"
                    alt="ZPS"
                    width={32}
                    height={32}
                  ></Image>
                </div>
                {workspace.name}
                {/* <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut> */}
              </DropdownMenuItem>
            ))}
            {/* <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2 p-2">
              <div className="bg-background flex size-6 items-center justify-center rounded-md border">
                <Plus className="size-4" />
              </div>
              <div className="text-muted-foreground font-medium">Add team</div>
            </DropdownMenuItem> */}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};

function areEqual(prevProps: any, nextProps: any) {
  return prevProps.entity === nextProps.entity;
}

export default React.memo(TeamSwitcher, areEqual);
