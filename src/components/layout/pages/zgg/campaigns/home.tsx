"use client";
import { useEffect, useState, Suspense } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useKeys } from "@/providers/keys-provider";
import { SkeletonLoading } from "@/components/layout/pages/zgg/common/SkeletonLoading";
import { useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";
import { ActionBar } from "./action-bar";
import { Header } from "./header";
import { ListCampaigns } from "./list-campaigns";
import { ListAdGroups } from "@/components/layout/pages/zgg/campaigns/list-ad-groups";
import { ListAdAssets } from "@/components/layout/pages/zgg/campaigns/list-ad-assets";

import {
  ColumnsIcon,
  PlusIcon,
  ChevronDownIcon,
  ChevronsLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsRightIcon,
} from "lucide-react";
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

export const GGCampaignsSection = () => {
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
  const adAccounts = workspace?.manageAdAccounts.filter((adAccount) => adAccount.id.length == 10);
  const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  const adAccountId = params.get("adAccountId") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";
  const selectedCampaignIds = params.get("campaignIds") == "" ? [] : (params.get("campaignIds")?.split(",") ?? []);
  const selectedAdGroupIds = params.get("adGroupIds") == "" ? [] : (params.get("adGroupIds")?.split(",") ?? []);
  const selectedAdAssetIds = params.get("adAssetIds") == "" ? [] : (params.get("adAssetIds")?.split(",") ?? []);
  const selectedView = params.get("view") ?? "campaigns";

  useEffect(() => {
    if (adAccountId != "" && adAccountId.length === 10) return;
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

  const [view, setView] = useState("campaigns");
  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);
  useEffect(() => {
    if (workspaceCode == "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("workspaceCode", workspaceCode);
    // Don't update view here to avoid conflicts with handleChangeView
    window.history.pushState({}, "", url.toString());
  }, [workspaceCode]);

  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!workspaceCode) return;

  const isLoading = false;

  const handleChangeView = (value: string) => {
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
            <Tabs value={view} onValueChange={handleChangeView} className="w-fullX mt-2 flex flex-col justify-start gap-2">
            <div className="flex items-center justify-between px-4">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="campaigns">
                    Campaigns
                    {selectedCampaignIds.length > 0 && <Badge>{selectedCampaignIds.length} selected</Badge>}
                  </TabsTrigger>
                  <TabsTrigger value="ad-groups">
                    Ad groups
                    {selectedAdGroupIds.length > 0 && <Badge>{selectedAdGroupIds.length} selected</Badge>}
                  </TabsTrigger>
                  <TabsTrigger value="ad-assets">Ad assets
                    {selectedAdAssetIds.length > 0 && <Badge>{selectedAdAssetIds.length} selected</Badge>}
                  </TabsTrigger>
              </TabsList>
              <Label htmlFor="view-selector" className="sr-only">
                View
              </Label>
              <Select value={view} onValueChange={handleChangeView}>
                <SelectTrigger className="flex w-fit lg:hidden" id="view-selector">
                  <SelectValue placeholder="Select a view" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="campaigns">Campaigns</SelectItem>
                    <SelectItem value="ad-groups">Ad groups</SelectItem>
                    <SelectItem value="ad-assets">Ad assets</SelectItem>
                </SelectContent>
              </Select>
            </div>
              <TabsContent value="campaigns" className="relative">
                <ListCampaigns />
              </TabsContent>
              <TabsContent value="ad-groups" className="relative w-[calc(100vw-17rem)]">
                <ListAdGroups />
              </TabsContent>
              <TabsContent value="ad-assets" className="relative w-[calc(100vw-17rem)]">
                <ListAdAssets />
              </TabsContent>
              {/* {view == "campaigns" && listCampaignsMemo}
              {view == "ad-groups" && listAdGroupsMemo}
              {view == "ad-assets" && listAdAssetsMemo} */}
            </Tabs>
        </>
      )}
    </>
  );
}
