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
import { PageConfig } from "@/lib/types";
import { useState, useEffect } from "react";

import { CreateUpdatePage } from "./create-update";
import { Button } from "@/components/ui/button";
import { SearchIcon } from "lucide-react";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

export const Header = ({ triggerRefresh }: { triggerRefresh: () => void }) => {
  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const search = params.get("search") ?? "";

  const [searchVal, setSearchVal] = useState<string>(search);
  const [openCreatePage, setOpenCreatePage] = useState<boolean>(false);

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

  const handleCreatePage = () => {
    /* router.push(
      `/fb/campaign-manage/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
    ); */
    setOpenCreatePage(true);
  };
  const handleSavePage = async (page: PageConfig) => {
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
                  <BreadcrumbLink href={`/fb/campaigns/?workspaceCode=${workspaceCode}`}>
                    Facebook Ad
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Pages</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleCreatePage}>Create New Page</Button>
          </div>
          <CreateUpdatePage
            // workspaceCode={workspaceCode}
            openCreatePage={openCreatePage}
            setOpenCreatePage={setOpenCreatePage}
            triggerRefresh={triggerRefresh}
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
