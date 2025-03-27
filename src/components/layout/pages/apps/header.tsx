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
import { AppConfig } from "@/lib/types";
import { useState } from "react";

import { SearchIcon, FilterIcon, CheckIcon, RefreshCcwIcon, Loader2Icon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CreateUpdateApp } from "./create-update-app";
import { Button } from "@/components/ui/button";

import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation"; // For Client

export const Header = ({ triggerRefresh }: { triggerRefresh: () => void }) => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const search = params.get("search") ?? "";

  const [searchVal, setSearchVal] = useState<string>(search);
  const [openCreateApp, setOpenCreateApp] = useState<boolean>(false);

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

  const handleCreateApp = () => {
    /* router.push(
      `/fb/campaign-manage/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
    ); */
    setOpenCreateApp(true);
  };
  const handleSaveApp = async (app: AppConfig) => {
    console.log(app);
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
                  <BreadcrumbPage>Apps</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleCreateApp}>Create New App</Button>
          </div>
          <CreateUpdateApp
            workspaceCode={workspaceCode}
            openCreateApp={openCreateApp}
            setOpenCreateApp={setOpenCreateApp}
            handleSave={handleSaveApp}
            triggerRefresh={triggerRefresh}
          />
        </div>
      </div>
      <div className="mb-2 flex justify-between gap-2 px-4">
        {/* <Tabs defaultValue={"list"} onValueChange={handleLayoutChange}>
          <TabsList>
            <TabsTrigger value="list">
              <ListIcon className="w-4 mr-2" /> List
            </TabsTrigger>
            <TabsTrigger value="board" disabled>
              <SquareKanbanIcon className="w-4 mr-2" /> Board
            </TabsTrigger>
          </TabsList>
        </Tabs> */}

        {/* <Select defaultValue={adAccountId ?? defaultAdAccountId} onValueChange={handleChangeAdAccount}>
          <SelectTrigger className="w-[250px] [&>span]:truncate">
            <SelectValue placeholder={adAccountId ?? defaultAdAccountId} />
          </SelectTrigger>
          <SelectContent>
            {adAccounts?.map((adAccount) => (
              <SelectItem key={adAccount.id} value={adAccount.id}>
                {adAccount.name} ({adAccount.id})
              </SelectItem>
            ))}
          </SelectContent>
        </Select> */}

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
