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
import { PopupCampaign } from "@/components/layout/pages/zgg/popup-campaign/popup-create";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { GoogleCampaignData, GoogleAdGroupData, GoogleAdData, GoogleAdAssetData } from "@/lib/types-gg";
import { TagConfig } from "@/lib/types";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

  // API hooks
  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListGGCampaigns,
  } = useApiGGCampaign();
  const { isLoading: isLoadingTag, isError: isErrorTag, getListTags } = useApiTag();

  // const userInfo = keys.userInfo;
  // const adAccounts = userInfo?.manageAdAccounts;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts.filter((adAccount) => adAccount.id.length == 10);
  const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  const adAccountId = params.get("adAccountId") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";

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

  // Campaign data states
  const [tags, setTags] = useState<TagConfig[]>([]);
  const [campaigns, setCampaigns] = useState<GoogleCampaignData[]>([]);
  const [campaignIds, setCampaignIds] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);

  // Ad Groups data states - extracted from campaigns
  const [selectedAdGroupIds, setSelectedAdGroupIds] = useState<string[]>([]);
  const [adGroups, setAdGroups] = useState<GoogleAdGroupData[]>([]);
  const [adGroupIds, setAdGroupIds] = useState<string[]>([]);

  // Ad Assets data states - extracted from ad groups
  const [selectedAdAssetIds, setSelectedAdAssetIds] = useState<string[]>([]);
  const [adAssets, setAdAssets] = useState<GoogleAdData[]>([]);
  const [adAssetIds, setAdAssetIds] = useState<string[]>([]);

  // PopupCampaign states
  const [currentEditCampaign, setCurrentEditCampaign] = useState<GoogleCampaignData | undefined>(undefined);
  const [currentEditAdGroup, setCurrentEditAdGroup] = useState<GoogleAdGroupData | undefined>(undefined);
  const [currentInputId, setCurrentInputId] = useState<string | undefined>(undefined);
  const [openPopupCampaign, setOpenPopupCampaign] = useState<boolean>(false);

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


  // Fetch campaigns function
  const fetchCampaigns = async () => {
    const responseData = await getListGGCampaigns({
      workspaceCode,
      adAccountId,
      gameId: params.get("gameId") ?? "",
      page: parseInt(params.get("page") ?? "1"),
      limit: parseInt(params.get("limit") ?? "10"),
      search: params.get("search") ?? "",
      country: (params.get("country") ?? "").toUpperCase(),
      from: params.get("from") ?? "",
      to: params.get("to") ?? "",
      status: params.get("status") ?? "",
    });
    const campaigns = responseData?.campaigns ?? [];
    const ids = responseData?.ids ?? [];
    const totalPages = responseData?.totalPages ?? 0;
    const totalRecords = responseData?.totalRecords ?? 0;

    setCampaigns(campaigns);
    setCampaignIds(ids);
    setTotalPages(totalPages);
    setTotalRecords(totalRecords);

    // Reset selected campaigns when campaigns data changes (refresh or new page)
    setSelectedCampaignIds([]);
  };

  // Fetch tags function
  const fetchTags = async () => {
    const responseData = await getListTags({ workspaceCode });
    const tags = responseData?.tags ?? [];
    setTags(tags);
  };

  // Extract ad groups from campaigns
  const extractAdGroupsFromCampaigns = () => {
    const allAdGroups: GoogleAdGroupData[] = [];
    const allAdGroupIds: string[] = [];

    campaigns
      .filter(campaign => selectedCampaignIds.length == 0 || selectedCampaignIds.includes(campaign.id))
      .forEach(campaign => {
        if (campaign.adGroups && campaign.adGroups.length > 0) {
          allAdGroups.push(...campaign.adGroups);
          allAdGroupIds.push(...campaign.adGroups.map(adGroup => adGroup.id));
        }
      });

    return {
      adGroups: allAdGroups,
      adGroupIds: allAdGroupIds,
      totalRecords: allAdGroups.length,
      totalPages: Math.ceil(allAdGroups.length / parseInt(params.get("limit") ?? "10"))
    };
  };

  // Extract ad assets from ad groups
  const extractAdAssetsFromAdGroups = () => {
    const allAdAssets: GoogleAdData[] = [];
    const allAdAssetIds: string[] = [];

    // Only extract ad assets from selected campaigns and selected ad groups
    campaigns
      .filter(campaign => selectedCampaignIds.length == 0 || selectedCampaignIds.includes(campaign.id))
      .forEach(campaign => {
        if (campaign.adGroups && campaign.adGroups.length > 0) {
          campaign.adGroups
            .filter(adGroup => selectedAdGroupIds.length == 0 || selectedAdGroupIds.includes(adGroup.id))
            .forEach(adGroup => {
              if (adGroup.ad) {
                allAdAssets.push(adGroup.ad);
                allAdAssetIds.push(adGroup.ad.id);
              }
            });
        }
      });

    return {
      adAssets: allAdAssets,
      adAssetIds: allAdAssetIds,
      totalRecords: allAdAssets.length,
      totalPages: Math.ceil(allAdAssets.length / parseInt(params.get("limit") ?? "10"))
    };
  };

  // Recalculate ad groups when selectedCampaignIds changes
  useEffect(() => {
    const { adGroups: newAdGroups, adGroupIds: newAdGroupIds } = extractAdGroupsFromCampaigns();
    setAdGroups(newAdGroups);
    setAdGroupIds(newAdGroupIds);
  }, [selectedCampaignIds, campaigns]);

  // Filter selectedAdGroupIds to only include those belonging to selectedCampaignIds
  useEffect(() => {
    // Only filter if there are selected campaigns, otherwise keep current selection
    if (selectedCampaignIds.length === 0) {
      // Don't clear selectedAdGroupIds when no campaigns are selected
      // This allows users to select ad groups without selecting campaigns
      return;
    }

    const { adGroupIds: validAdGroupIds } = extractAdGroupsFromCampaigns();
    setSelectedAdGroupIds(prev =>
      prev.filter(adGroupId => validAdGroupIds.includes(adGroupId))
    );
  }, [selectedCampaignIds, campaigns]);

  // Recalculate ad assets when selectedCampaignIds or selectedAdGroupIds changes
  useEffect(() => {
    const { adAssets: newAdAssets, adAssetIds: newAdAssetIds } = extractAdAssetsFromAdGroups();
    setAdAssets(newAdAssets);
    setAdAssetIds(newAdAssetIds);
  }, [selectedCampaignIds, selectedAdGroupIds, campaigns]);

  // Filter selectedAdAssetIds to only include those belonging to selectedAdGroupIds
  useEffect(() => {
    // Only filter if there are selected ad groups, otherwise keep current selection
    if (selectedAdGroupIds.length === 0) {
      // Don't clear selectedAdAssetIds when no ad groups are selected
      // This allows users to select ad assets without selecting ad groups
      return;
    }

    const { adAssetIds: validAdAssetIds } = extractAdAssetsFromAdGroups();
    setSelectedAdAssetIds(prev =>
      prev.filter(adAssetId => validAdAssetIds.includes(adAssetId))
    );
  }, [selectedAdGroupIds, campaigns]);

  const limit = parseInt(params.get("limit") ?? "10");
  const search = params.get("search") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const gameId = params.get("gameId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const status = params.get("status") ?? "";
  // Fetch data when component mounts or dependencies change
  useEffect(() => {
    if (!adAccountId || !workspaceCode) return;
    fetchCampaigns();
    // fetchTags();
    // }, [adAccountId, workspaceCode, params]);
  }, [adAccountId, workspaceCode, limit, search, country, from, to, gameId, page, status]);

  if (!inited) return;
  if (!workspaceCode) return;

  const isLoading = false;

  const handleChangeView = (value: string) => {
    setView(value);
  }

  // Handle campaign selection and tab change
  const handleCampaignSelectAndViewAdGroups = (campaignId: string) => {
    // Select only this campaign
    setSelectedCampaignIds([campaignId]);
    // Change to ad groups tab
    setView("ad-groups");
  }

  // Handle ad group selection and tab change
  const handleAdGroupSelectAndViewAdAssets = (adGroupId: string) => {
    // Select only this ad group
    setSelectedAdGroupIds([adGroupId]);
    // Change to ad assets tab
    setView("ad-assets");
  }

  // Handle edit campaign from list-campaigns
  const handleEditCampaign = (campaign: GoogleCampaignData) => {
    setCurrentEditCampaign(campaign);
    setCurrentEditAdGroup(undefined); // Clear ad group selection when editing campaign
    setCurrentInputId(undefined);
    setOpenPopupCampaign(true);
  }

  // Handle edit ad group from list-ad-groups
  const handleEditAdGroup = (adGroup: GoogleAdGroupData) => {
    // Find the campaign that contains this ad group
    const parentCampaign = campaigns.find(campaign =>
      campaign.adGroups?.some(ag => ag.id === adGroup.id)
    );
    if (parentCampaign) {
      setCurrentEditCampaign(parentCampaign);
      setCurrentEditAdGroup(adGroup);
      setCurrentInputId(undefined);
      setOpenPopupCampaign(true);
    }
  }

  // Handle edit ad asset from list-ad-assets
  const handleEditAdAsset = (adAsset: GoogleAdData, inputId: string) => {
    // Find the campaign that contains this ad asset
    const parentCampaign = campaigns.find(campaign =>
      campaign.adGroups?.some(adGroup => adGroup.ad?.id === adAsset.id)
    );
    if (parentCampaign) {
      const parentAdGroup = parentCampaign.adGroups?.find(adGroup => adGroup.ad?.id === adAsset.id);
      console.log("adAsset", inputId);
      setCurrentInputId(inputId);
      setCurrentEditAdGroup(parentAdGroup);
      setCurrentEditCampaign(parentCampaign);
      setOpenPopupCampaign(true);
    }
  }

  // Handle checkbox change for campaigns
  const handleCheckboxChange = (campaignPlatformId: string, checked: boolean) => {
    if (campaignPlatformId == "all") {
      if (checked) {
        setSelectedCampaignIds(campaignIds);
      } else {
        setSelectedCampaignIds([]);
      }
    } else {
      if (checked) {
        setSelectedCampaignIds((prev) => [...prev, campaignPlatformId]);
      } else {
        setSelectedCampaignIds((prev) => prev.filter((code) => code !== campaignPlatformId));
      }
    }
  };

  // Handle checkbox change for ad groups
  const handleAdGroupCheckboxChange = (adGroupId: string, checked: boolean) => {
    if (adGroupId == "all") {
      if (checked) {
        const { adGroupIds } = extractAdGroupsFromCampaigns();
        setSelectedAdGroupIds(adGroupIds);
      } else {
        setSelectedAdGroupIds([]);
      }
    } else {
      if (checked) {
        setSelectedAdGroupIds((prev) => [...prev, adGroupId]);
      } else {
        setSelectedAdGroupIds((prev) => prev.filter((code) => code !== adGroupId));
      }
    }
  };

  // Handle checkbox change for ad assets
  const handleAdAssetCheckboxChange = (adAssetId: string, checked: boolean) => {
    if (adAssetId == "all") {
      if (checked) {
        const { adAssetIds } = extractAdAssetsFromAdGroups();
        setSelectedAdAssetIds(adAssetIds);
      } else {
        setSelectedAdAssetIds([]);
      }
    } else {
      if (checked) {
        setSelectedAdAssetIds((prev) => [...prev, adAssetId]);
      } else {
        setSelectedAdAssetIds((prev) => prev.filter((code) => code !== adAssetId));
      }
    }
  };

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
      {/* PopupCampaign for editing */}
      {currentEditCampaign && (
        <PopupCampaign
          open={openPopupCampaign}
          setOpen={(isOpen) => {
            setOpenPopupCampaign(isOpen);
            if (!isOpen) {
              setCurrentEditCampaign(undefined);
              setCurrentEditAdGroup(undefined);
              setCurrentInputId(undefined);
            }
          }}
          refreshCampaignList={fetchCampaigns}
          currentCampaign={currentEditCampaign}
          currentEditAdGroup={currentEditAdGroup}
          currentEditInputId={currentInputId}
          onEditInputIdComplete={() => setCurrentInputId(undefined)}
        />
      )}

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

            <ActionBar
              defaultColumns={[]}
              totalRecords={totalRecords}
              // handleUpdateBulkEdit={handleUpdateBulkEdit}
              // openBulkSection={openBulkSection}
              // setOpenBulkSection={setOpenBulkSection}
              // showConfirmTurn={showConfirmTurn}
              // setShowConfirmTurn={setShowConfirmTurn}
              selectedCampaignIds={selectedCampaignIds}
              selectedAdGroupIds={selectedAdGroupIds}
              selectedAdAssetIds={selectedAdAssetIds}
              refreshCampaignList={fetchCampaigns}
              campaigns={campaigns}
              currentTab={view}
            />
            <TabsContent value="campaigns" className="relative">
              <ListCampaigns
                campaigns={campaigns}
                campaignIds={campaignIds}
                totalPages={totalPages}
                totalRecords={totalRecords}
                selectedCampaignIds={selectedCampaignIds}
                tags={tags}
                isLoading={isLoadingCampaign}
                isError={isErrorCampaign}
                onCheckboxChange={handleCheckboxChange}
                onRefresh={fetchCampaigns}
                onCampaignSelectAndViewAdGroups={handleCampaignSelectAndViewAdGroups}
                onEditCampaign={handleEditCampaign}
              />
            </TabsContent>
            <TabsContent value="ad-groups" className="relative w-[calc(100vw-17rem)]">
              <ListAdGroups
                adGroups={adGroups}
                adGroupIds={adGroupIds}
                totalRecords={adGroups.length}
                totalPages={Math.ceil(adGroups.length / parseInt(params.get("limit") ?? "10"))}
                selectedAdGroupIds={selectedAdGroupIds}
                tags={tags}
                campaigns={campaigns}
                isLoading={isLoadingCampaign}
                isError={isErrorCampaign}
                onCheckboxChange={handleAdGroupCheckboxChange}
                onRefresh={fetchCampaigns}
                onAdGroupSelectAndViewAdAssets={handleAdGroupSelectAndViewAdAssets}
                onEditAdGroup={handleEditAdGroup}
              />
            </TabsContent>
            <TabsContent value="ad-assets" className="relative w-[calc(100vw-17rem)]">
              <ListAdAssets
                adAssets={adAssets}
                adAssetIds={adAssetIds}
                totalRecords={adAssets.length}
                totalPages={Math.ceil(adAssets.length / parseInt(params.get("limit") ?? "10"))}
                selectedAdAssetIds={selectedAdAssetIds}
                tags={tags}
                campaigns={campaigns}
                adGroups={adGroups}
                isLoading={isLoadingCampaign}
                isError={isErrorCampaign}
                onCheckboxChange={handleAdAssetCheckboxChange}
                onRefresh={fetchCampaigns}
                onEditAdAsset={handleEditAdAsset}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </>
  );
}
