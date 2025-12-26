"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { ChevronsUpDownIcon, CheckIcon } from "lucide-react";
import { WorkspaceConfig } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { toast } from "sonner";
import * as React from "react";

const WorkspaceSwitcher = () => {
  const router = useRouter();

  const { getListWorkspaces } = useApiWorkspace();
  const [activeWorkspace, setActiveWorkspace] = React.useState<WorkspaceConfig | null>(null);
  const [listWorkspace, setListWorkspace] = useState<WorkspaceConfig[]>([]);
  const params = useSearchParams();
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

    const url = `/?workspaceCode=${workspaceCode}`;
    document.location.href = url;
    // router.push(url);
  };

  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          role="combobox"
          aria-expanded={open}
          className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
        >
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg">
            <Image
              src="/assets/images/zps_icon_square.png"
              alt="ZPS"
              width={32}
              height={32}
            />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-" : ""}UA-Booster`}</span>
            <span className="truncate text-xs">
              {activeWorkspace ? activeWorkspace.name : "Loading..."}
            </span>
          </div>
          <ChevronsUpDownIcon className="ml-auto size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] min-w-56 p-0"
        align="start"
        side="bottom"
        sideOffset={4}
      >
        <Command>
          <CommandInput placeholder="Search workspace..." />
          <CommandList>
            <CommandEmpty>No workspace found.</CommandEmpty>
            <CommandGroup heading="Workspaces">
              {listWorkspace.map((workspace) => (
                <CommandItem
                  key={workspace.workspaceCode}
                  value={workspace.name}
                  onSelect={() => {
                    handleChangeTeam(workspace.workspaceCode);
                    setOpen(false);
                  }}
                  className="gap-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-sm border">
                    <Image
                      src="/assets/images/zps_icon_square.png"
                      alt="ZPS"
                      width={32}
                      height={32}
                    />
                  </div>
                  {workspace.name}
                  <CheckIcon
                    className={cn(
                      "ml-auto size-4",
                      activeWorkspace?.workspaceCode === workspace.workspaceCode
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

function areEqual(prevProps: any, nextProps: any) {
  return prevProps.entity === nextProps.entity;
}

export default React.memo(WorkspaceSwitcher, areEqual);
