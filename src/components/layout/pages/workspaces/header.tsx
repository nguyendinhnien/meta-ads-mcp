"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { WorkspaceConfig } from "@/lib/types";
import { useState } from "react";

import { CreateUpdateWorkspace } from "./create-update";
import { Button } from "@/components/ui/button";
import { SearchIcon } from "lucide-react";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

export const Header = ({ triggerRefresh }: { triggerRefresh: () => void }) => {
  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const workspaceCode = params.get("workspaceCode") ?? "";
  const search = params.get("search") ?? "";
  const pages = keys?.pages ?? [];
  const apps = keys?.apps ?? [];
  const games = keys?.games ?? [];
  const countries = keys?.countries ?? [];
  const adAccounts = keys?.adAccounts ?? [];

  const [searchVal, setSearchVal] = useState<string>(search);
  const [openCreateWorkspace, setOpenCreateWorkspace] = useState<boolean>(false);

  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>();

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      setSearchVal(e.target.value);
      const url = new URL(window.location.href);
      url.searchParams.set("page", "1");
      url.searchParams.set("search", e.target.value);
      window.history.pushState({}, "", url.toString());
    }, 500);

    setSearchTimeout(timeout);
  };

  const handleCreateWorkspace = () => {
    /* router.push(
      `/fb/campaign-manage/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
    ); */
    setOpenCreateWorkspace(true);
  };
  const handleSavePage = async (page: WorkspaceConfig) => {
    console.log(page);
  };

  const userInfo = keys.userInfo;

  if (!userInfo) {
    return null;
  }

  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hiddenX md:blockX">
                  <BreadcrumbLink href={`/admin/workspaces`}>Administrator</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Workspaces</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleCreateWorkspace}>Create New Workspace</Button>
          </div>
          <CreateUpdateWorkspace
            openCreateWorkspace={openCreateWorkspace}
            setOpenCreateWorkspace={setOpenCreateWorkspace}
            triggerRefresh={triggerRefresh}
            pages={pages}
            apps={apps}
            games={games}
            adAccounts={adAccounts}
            countries={countries}
          />
        </div>
      </div>
      <div className="mb-2 flex justify-between gap-2 px-4">
        <div className="relative flex items-center">
          <Input
            onChange={handleSearch}
            type="text"
            defaultValue={searchVal}
            placeholder="Search..."
            className={`pl-10`}
          />
          <SearchIcon className="text-muted-foreground absolute left-3" size={20} />
        </div>
      </div>
    </header>
  );
};
