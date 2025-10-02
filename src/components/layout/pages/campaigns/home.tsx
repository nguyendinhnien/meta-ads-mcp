"use client";
import { useEffect, useState, Suspense } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useKeys } from "@/providers/keys-provider";
import { SkeletonLoading } from "./SkeletonLoading";
// import { BoardCampaigns } from "./board";

import { useSearchParams } from "next/navigation";
import { OverviewCampaigns } from "./overview";
import { Label } from "@/components/ui/label";
import { ActionBar } from "./action-bar";
import { ListCampaigns } from "./list";
import { Header } from "./header";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const CampaignsSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);
  const { keys } = useKeys();

  // const userInfo = keys.userInfo;
  // const adAccounts = userInfo?.manageAdAccounts;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;
  // console.log(adAccounts);

  const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  const adAccountId = params.get("adAccountId") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";
  const viewParam = params.get("view") ?? "overview";

  useEffect(() => {
    if (adAccountId != "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", defaultId);
    window.history.pushState({}, "", url.toString());
  }, [adAccountId, defaultId]);

  useEffect(() => {
    if (workspaceCode == "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("workspaceCode", workspaceCode);
    window.history.pushState({}, "", url.toString());
  }, [workspaceCode]);

  const [view, setView] = useState(viewParam);
  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!workspaceCode) return;

  const isLoading = false;

  const handleChangeView = (value: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("view", value);
    window.history.pushState({}, "", url.toString());
    setView(value);
  }

  if (adAccounts?.length == 0) {
    return (
      <div className="mt-10 text-center">
        <h1 className="text-2xl font-bold">No ad account found</h1>
        <p className="mt-2 text-gray-500">Please add an ad account to continue</p>
      </div>
    );
  }

  return (
    <>
      {isLoading ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
          <Header />
          <Separator className="my-2" />
          <Tabs value={view} onValueChange={handleChangeView} className="w-fullX mt-2 flex flex-col justify-start gap-2">
            <div className="flex items-center justify-between px-4">
              <Label htmlFor="view-selector" className="sr-only">
                View
              </Label>
              {/* <Select value={view} onValueChange={handleChangeView}>
                <SelectTrigger className="flex w-fit lg:hidden" id="view-selector">
                  <SelectValue placeholder="Select a view" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="overview">
                    Overview
                  </SelectItem>
                  <SelectItem value="list">List Campaigns</SelectItem>
                </SelectContent>
              </Select> */}
              <TabsList className="hiddenX lg:flex">
                <TabsTrigger value="overview">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="list">List Campaigns</TabsTrigger>
              </TabsList>
              <div className="text-sm text-muted-foreground">*Statistics based on date range</div>
            </div>
            <TabsContent value="overview" className="relative">
              <OverviewCampaigns handleChangeView={handleChangeView} />
            </TabsContent>
            <TabsContent value="list" className="relative w-[calc(100vw-17rem)]">
              <ListCampaigns />
            </TabsContent>

          </Tabs>

          {/* {keys.options?.campaigns?.layout=="board" && <BoardCampaigns />} */}
        </>
      )}
    </>
  );
}
