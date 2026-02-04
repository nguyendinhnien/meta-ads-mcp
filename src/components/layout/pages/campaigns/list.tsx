"use client";
import {
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { collectLog, formatNumberWithThousandSeparator, formatCurrency, formatDateTime, formatPercent, cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { Status, Budget } from "./components";
import { SkeletonOverviewLoading } from "./SkeletonOverviewLoading";
import getUnicodeFlagIcon from "country-flag-icons/unicode";
import { SparklesIcon } from "@/components/animate-ui/icons/sparkles"
import { AiModal } from "./ai-modal";
import { ObjectiveBadge } from "@/components/custom/objective-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

import {
  EditIcon,
  CopyIcon,
  ExternalLinkIcon,
  ChevronsLeftIcon,
  ChevronLeftIcon,
  ChevronsRightIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  EllipsisVerticalIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation"; // For Client

import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignConfig, TagConfig } from "@/lib/types";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { ActionBar } from "./action-bar";
import { FeaturesConst } from "@/constants/build-config";


import CopyId from "@/components/custom/copy-id";
import { toast } from "sonner";

export const ListCampaigns = () => {
  const { keys } = useKeys();
  const router = useRouter();

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListCampaigns,
  } = useApiCampaign();
  const { isLoading: isLoadingTag, isError: isErrorTag, getListTags } = useApiTag();

  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const visible = params.get("visible") ?? "";

  const defaultColumns = ["status", "totalDailyBudget", "installs", "cpi", "spend", "reach", "impressions", "clicks", "cpm", "ctr", "cti"];
  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const rand = params.get("rand") ?? "";
  const userInfo = keys.userInfo;
  // const countries = keys.countries;
  // const workspace = keys.workspace;

  const [tags, setTags] = useState<TagConfig[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [campaignIds, setCampaignIds] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);


  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);
  const [selectedAiCampaigns, setSelectedAiCampaigns] = useState<{ id: string, name: string }[]>([]);
  const [openAiModal, setOpenAiModal] = useState<boolean>(false);

  // const [totalChecked, setTotalChecked] = useState<number>(0);
  const handleCheckboxChange = (campaignPlatformId: string, checked: boolean) => {
    if (campaignPlatformId == "all") {
      // Select all
      if (checked) {
        // setSelectedCampaignIds(campaigns.map((campaign) => campaign.campaignPlatformId));
        setSelectedCampaignIds(campaignIds);
        // setTotalChecked(totalRecords);
      } else {
        setSelectedCampaignIds([]);
        // setTotalChecked(0);
      }
    } else {
      if (checked) {
        setSelectedCampaignIds((prev) => [...prev, campaignPlatformId]);
        // setTotalChecked((prev) => prev + 1);
      } else {
        setSelectedCampaignIds((prev) => prev.filter((code) => code !== campaignPlatformId));
        // setTotalChecked((prev) => prev - 1);
      }
    }
  };

  const handleAiSelect = (id: string, name: string) => {

    if (selectedCampaignIds.length > 0) {
      const newSelectedCampaignIds = Array.from(new Set([...selectedCampaignIds, id]));
      // unique
      setSelectedCampaignIds(newSelectedCampaignIds);

      const selectedAiCampaigns = [] as { id: string, name: string }[];
      newSelectedCampaignIds.forEach((campaignId) => {
        const campaign = campaigns.find((c) => c.campaignPlatformId === campaignId);

        selectedAiCampaigns.push({ id: campaignId, name: campaign?.campaignName ?? "" });
      });
      setSelectedAiCampaigns(selectedAiCampaigns);

    } else {
      setSelectedAiCampaigns([{ id, name }]);
    }
    setOpenAiModal(true);

  }

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);

  const handleClone = (campaignCode: string) => {
    router.push(
      `/fb/campaign-manage/?campaignCode=${campaignCode}&workspaceCode=${workspaceCode}&action=copy`,
    );
  };
  const handleEdit = (campaignCode: string) => {
    router.push(
      `/fb/campaign-manage/?campaignCode=${campaignCode}&workspaceCode=${workspaceCode}&action=edit`,
    );
  };
  const handleViewFacebook = (campaign_platform_id: string) => {
    // Open URL
    window.open(
      `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&global_scope_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&nav_entry_point=lep_237&selected_campaign_ids=${campaign_platform_id}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`,
      "_blank",
    );
  };


  // Store getListCampaigns in a ref to prevent it from causing infinite loops
  const getListCampaignsRef = useRef(getListCampaigns);
  const getListTagsRef = useRef(getListTags);

  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
    getListTagsRef.current = getListTags;
  }, [getListCampaigns, getListTags]);

  useEffect(() => {
    if (!userInfo || !adAccountId || !workspaceCode) return;

    const fetchCampaigns = async () => {
      const responseData = await getListCampaignsRef.current({
        workspaceCode,
        adAccountId,
        gameId,
        page,
        limit,
        search,
        country,
        from,
        to,
      });
      if (responseData?.error) {
        // Force logout if error
        // document.location.href = "/login";
        toast.error("Error fetching campaigns");
        return;
      }
      const campaigns = responseData?.campaigns ?? [];
      const ids = responseData?.ids ?? [];
      const totalPages = responseData?.totalPages ?? 0;
      const totalRecords = responseData?.totalRecords ?? 0;

      // sort with active
      /* campaigns.sort((a: CampaignConfig, b: CampaignConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */

      // splice campaigns to 1 campaign
      // const campaigns2 = campaigns.slice(0, 1);

      setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
      setCampaignIds(ids);
      setTotalPages(totalPages);
      setTotalRecords(totalRecords);
    };
    fetchCampaigns();

    const fetchTags = async () => {
      const responseData = await getListTagsRef.current({ workspaceCode });
      const tags = responseData?.tags ?? [];

      setTags(tags);
    };
    fetchTags();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_CAMPAIGN",
      adAccountId,
    });
  }, [adAccountId, country, gameId, page, search, from, to, workspaceCode, limit, userInfo, rand]);


  /*
  // Fix for next 16
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    url.searchParams.set("search", search);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("country", country);
    url.searchParams.set("gameId", gameId);
    url.searchParams.set("workspaceCode", workspaceCode);
    url.searchParams.set("adAccountId", adAccountId);
    url.searchParams.set("visible", selectedColumns.join(","));
    url.searchParams.set("limit", limit.toString());
    window.history.pushState({}, "", url.toString());
  }, [adAccountId, country, gameId, page, search, from, to, workspaceCode, limit, userInfo, selectedColumns]); */

  const handlePage = (e: any, newPage: number) => {
    e.preventDefault();

    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };

  const handleLimit = (limit: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("limit", limit.toString());
    window.history.pushState({}, "", url.toString());
  };

  /* const handleUpdateBulkEdit = (action: string, data: any) => {

    console.log("action", action);

    console.log("selectedCampaignIds", selectedCampaignIds);

    if (action == 'status') {
      console.log("data", data);
      // Update Queue turn on/off campaign

      // Close confirm
      setShowConfirmTurn("");
    }
  }; */

  const [sortConfig, setSortConfig] = useState<{ field: string; direction: "asc" | "desc" } | null>(null);

  const handleSort = (e: React.MouseEvent, field: string) => {
    e.preventDefault();

    let direction: "asc" | "desc" = "desc";
    if (sortConfig && sortConfig.field === field) {
      direction = sortConfig.direction === "desc" ? "asc" : "desc";
    }

    setSortConfig({ field, direction });

    const sortedCampaigns = [...campaigns].sort((a, b) => {
      let aValue: number = 0;
      let bValue: number = 0;

      if (field === "installs") {
        aValue = a.insights.installs ?? 0;
        bValue = b.insights.installs ?? 0;
      } else if (field === "cpi") {
        aValue = a.insights.cpi ?? 0;
        bValue = b.insights.cpi ?? 0;
      } else if (field === "spend") {
        aValue = a.insights.spend ?? 0;
        bValue = b.insights.spend ?? 0;
      }
      else if (field === "reach") {
        aValue = a.insights.reach ?? 0;
        bValue = b.insights.reach ?? 0;
      }
      else if (field === "impressions") {
        aValue = a.insights.impressions ?? 0;
        bValue = b.insights.impressions ?? 0;
      } else if (field === "clicks") {
        aValue = a.insights.clicks ?? 0;
        bValue = b.insights.clicks ?? 0;
      } else if (field === "cpm") {
        aValue = a.insights.cpm ?? 0;
        bValue = b.insights.cpm ?? 0;
      } else if (field === "ctr") {
        aValue = a.insights.ctr ?? 0;
        bValue = b.insights.ctr ?? 0;
      } else if (field === "cti") {
        aValue = a.insights.cti ?? 0;
        bValue = b.insights.cti ?? 0;
      } else if (field === "totalDailyBudget") {
        aValue = a.totalDailyBudget ?? 0;
        bValue = b.totalDailyBudget ?? 0;
      } else if (field === "status") {
        // For status, we can use a custom logic to sort based on the status string
        const statusOrder = {
          "ACTIVE": 1,
          "PAUSED": 2,
          "ARCHIVED": 3,
        };
        aValue = statusOrder[a.status as keyof typeof statusOrder] ?? 999; // Default to a high number if status not found
        bValue = statusOrder[b.status as keyof typeof statusOrder] ?? 999; // Default to a high number if status not found
      }
      // Add more sorting logic for other fields if needed

      if (direction === "asc") {
        return aValue - bValue;
      } else {
        return bValue - aValue;
      }
    });

    setCampaigns(sortedCampaigns);
  };

  return (
    <>
      <ActionBar
        defaultColumns={defaultColumns}
        totalRecords={totalRecords}
        // handleUpdateBulkEdit={handleUpdateBulkEdit}
        // openBulkSection={openBulkSection}
        // setOpenBulkSection={setOpenBulkSection}
        // showConfirmTurn={showConfirmTurn}
        // setShowConfirmTurn={setShowConfirmTurn}
        selectedCampaignIds={selectedCampaignIds}
      />
      <div className="bg-muted/20 mx-4 mb-4 flex h-fullX flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="w-full rounded-xl p-3 shadow-md">
          {/* Make overlay loading */}
          {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}
          <ScrollArea className="relative w-full rounded-sm border pb-2 h-[550px] overflow-hidden">
            <div className=" gap-2 text-sm bg-white dark:bg-white/10 table-header-wrapper sticky top-0 z-10 bg-card flex items-center border-b ">
              <div className="w-[50px] flex justify-center items-center">
                {/* <Checkbox
                  className="bg-secondary/10"
                  aria-label="Select All"
                  checked={selectedCampaignIds.length == totalRecords && totalRecords > 0}
                  onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                /> */}
              </div>
              <div className="w-[450px] py-2">
                {totalRecords > 1 ? `Campaigns (${totalRecords})` : "Campaign"}
              </div>
              <div className="w-[60px]" />
              {/* <div className="w-[120px] ">
                <a href="#" className="mr-1">Updated</a>
                <ChevronDownIcon className="size-4" />
              </div> */}
              {selectedColumns.includes("status") && (
                <div className="w-[80px] items-center gap-1"><a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "status")}
                >
                  {sortConfig?.field === "status" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} Status
                </a></div>
              )}
              {selectedColumns.includes("totalDailyBudget") && (
                <div className="w-[120px] flex flex-nowrap items-center justify-end">

                  <a
                    href="#"
                    className="flex items-center gap-1"
                    onClick={(e) => handleSort(e, "totalDailyBudget")}
                  >
                    {sortConfig?.field === "totalDailyBudget" && (
                      sortConfig.direction === "asc" ? (
                        <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                      ) : (
                        <ChevronDownIcon className="size-4 transition-transform" />
                      )
                    )} Daily Budget

                  </a>
                </div>
              )}
              {selectedColumns.includes("installs") && (
                <div className="w-[80px] flex flex-nowrap items-center justify-end">
                  <a
                    href="#"
                    className="flex items-center gap-1"
                    onClick={(e) => handleSort(e, "installs")}
                  >
                    {sortConfig?.field === "installs" && (
                      sortConfig.direction === "asc" ? (
                        <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                      ) : (
                        <ChevronDownIcon className="size-4 transition-transform" />
                      )
                    )} Installs

                  </a>
                </div>
              )}
              {selectedColumns.includes("cpi") && (<div className="w-[80px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "cpi")}
                >
                  {sortConfig?.field === "cpi" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} CPI

                </a>
              </div>)}
              {selectedColumns.includes("spend") && (<div className="w-[90px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "spend")}
                >
                  {sortConfig?.field === "spend" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} Spend

                </a>

              </div>)}
              {selectedColumns.includes("reach") && (<div className="w-[80px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "reach")}
                >
                  {sortConfig?.field === "reach" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} Reach

                </a>
              </div>)}
              {selectedColumns.includes("impressions") && (<div className="w-[100px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "impressions")}
                >
                  {sortConfig?.field === "impressions" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} Impressions

                </a>

              </div>)}
              {selectedColumns.includes("clicks") && (<div className="w-[100px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "clicks")}
                >
                  {sortConfig?.field === "clicks" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} Clicks (Out.)
                </a>
              </div>)}
              {selectedColumns.includes("cpm") && (<div className="w-[70px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "cpm")}
                >
                  {sortConfig?.field === "cpm" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} CPM
                </a>

              </div>)}
              {selectedColumns.includes("ctr") && (<div className="w-[70px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "ctr")}
                >
                  {sortConfig?.field === "ctr" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} CTR
                </a>

              </div>)}
              {selectedColumns.includes("cti") && (<div className="w-[70px] flex flex-nowrap items-center justify-end">
                <a
                  href="#"
                  className="flex items-center gap-1"
                  onClick={(e) => handleSort(e, "cti")}
                >
                  {sortConfig?.field === "cti" && (
                    sortConfig.direction === "asc" ? (
                      <ChevronDownIcon className="size-4 rotate-180 transition-transform" />
                    ) : (
                      <ChevronDownIcon className="size-4 transition-transform" />
                    )
                  )} CTI
                </a>
              </div>)}
              <div className="w-[30px]"></div>
            </div>
            {false && <TableHeader>
              <TableRow>
                <TableHead>
                  <div className="w-[40px] text-center">
                    <Checkbox
                      className="bg-secondary/10"
                      aria-label="Select All"
                      checked={selectedCampaignIds.length == totalRecords && totalRecords > 0}
                      onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                    /></div>
                </TableHead>
                <TableHead>
                  <div className="w-[400px]">
                    {totalRecords > 1 ? `Campaigns (${totalRecords})` : "Campaign"}</div>
                </TableHead>
                <TableHead></TableHead>
                <TableHead><div className="flex flex-nowrap"><a href="#">Updated</a> <ChevronDownIcon /></div></TableHead>
                {selectedColumns.includes("status") && <TableHead>Status</TableHead>}
                {selectedColumns.includes("totalDailyBudget") && <TableHead className="py-1">Daily Budget</TableHead>}
                {/* <TableHead>Daily Budget</TableHead> */}
                {selectedColumns.includes("install") && <TableHead><div className="flex flex-nowrap"><a href="#">Installs</a> {/* <ChevronDownIcon /> */}</div></TableHead>}
                <TableHead>CPI</TableHead>
                <TableHead>Spend</TableHead>
                <TableHead>Reach</TableHead>
                <TableHead>Impression</TableHead>
                <TableHead>Click</TableHead>
                <TableHead>CPM</TableHead>
                <TableHead>CTR</TableHead>
                <TableHead>CTI</TableHead>
              </TableRow>
            </TableHeader>}
            <div className="mt-[5px] flex flex-col">
              {isErrorCampaign && (
                <div className="flex w-full justify-center items-center py-10">
                  <span className="text-center w-full">Error fetching data</span>
                </div>
              )}
              {(isLoadingCampaign && campaigns.length == 0) && (
                <div className="flex w-full">
                  <div className="w-full">
                    <SkeletonOverviewLoading />
                  </div>
                </div>
              )}
              {!isLoadingCampaign && campaigns.length == 0 && (
                <div className="flex w-full justify-center items-center py-10">
                  <span className="w-full p-5">No data found</span>
                </div>
              )}
              {campaigns.map((campaign, index) => (
                <div
                  key={index}
                  className="gap-2 flex items-center border-b last:border-b-0 hover:bg-muted/40 transition-colors group"
                >
                  <div className="w-[50px] flex justify-center items-center">
                    <Checkbox
                      className="bg-secondary/10"
                      checked={selectedCampaignIds.includes(campaign.campaignPlatformId)}
                      onCheckedChange={(checked) =>
                        handleCheckboxChange(campaign.campaignPlatformId, Boolean(checked))
                      }
                    />
                  </div>
                  <div
                    className="w-[450px] py-2 cursor-pointerX  text-base text-primaryX"
                  // onClick={() => handleEdit(campaign.campaignCode)}
                  >
                    <div className="flex gap-1 justify-start items-start ">
                      {FeaturesConst.aiAnalysisCampaign &&
                        <Button asChild variant={"ghost"} className="size-5" size="icon" onClick={() => handleAiSelect(campaign.campaignPlatformId, campaign.campaignName)}>
                          {/* <BotIcon size={20} animateOnHover className={cn("cursor-pointer min-w-6 transition-transform duration-200 hover:scale-130", (campaign?.insights?.installs > 0 ? "" : "hidden"))} /> */}
                          <SparklesIcon animateOnHover className={cn("cursor-pointer min-w-6 transition-transform duration-200 hover:scale-120 text-purple-500")} />
                        </Button>
                      }
                      {FeaturesConst.campaignAEO &&
                        <ObjectiveBadge value={campaign.optimizationGoal} />
                      }
                      {/* {campaign?.campaignNameObj?.country && getUnicodeFlagIcon(campaign.campaignNameObj.country.toUpperCase())} */}
                      <div className="truncate campaign_name">
                        {campaign.campaignName}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground flex gap-1 items-center">
                      <CopyId id={campaign.campaignPlatformId} /> <div className="ml-1">Start date: {formatDateTime(campaign.startTime, true)} - End date: {formatDateTime(campaign.endTime, true)}</div>
                    </div>
                  </div>
                  <div className="w-[60px] flex justify-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant={"outline"} size="icon" className="size-8">
                          <EllipsisVerticalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>At: {formatDateTime(campaign.updatedTime)}</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleEdit(campaign.campaignCode)}>
                            <EditIcon className="mr-2 size-4" />
                            <span>Edit</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleClone(campaign.campaignCode)}>
                            <CopyIcon className="mr-2 size-4" />
                            <span>Duplicate</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleViewFacebook(campaign.campaignPlatformId)}>
                            <ExternalLinkIcon className="mr-2 size-4" />
                            <span>View on FB</span>
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {/* <div className="w-[120px]">
                    {formatDateTime(campaign.updatedTime)}
                  </div> */}
                  {selectedColumns.includes("status") && (
                    <div className="w-[80px]">
                      <Status status={campaign.status} />
                    </div>
                  )}
                  {selectedColumns.includes("totalDailyBudget") && (
                    <div className="w-[120px] text-right">
                      {campaign.dailyBudget > 0 ? "" : "Adset"}{" "}
                      {campaign.totalDailyBudget > 0 && <Budget budget={formatCurrency(campaign.totalDailyBudget)} />}
                    </div>
                  )}
                  {selectedColumns.includes("installs") && (
                    <div className="w-[80px] text-right">
                      {campaign.insights.installs ?? 0}
                    </div>
                  )}
                  {selectedColumns.includes("cpi") && (<div className="w-[80px] text-right">{formatCurrency(campaign.insights.cpi)}</div>)}
                  {selectedColumns.includes("spend") && (<div className="w-[90px] text-right">
                    {campaign.insights.spend > 0 && formatCurrency(campaign.insights.spend)}
                  </div>)}
                  {selectedColumns.includes("reach") && (<div className="w-[80px] text-right">
                    {formatNumberWithThousandSeparator(campaign.insights.reach)}
                  </div>)}
                  {selectedColumns.includes("impressions") && (<div className="w-[100px] text-right">
                    {formatNumberWithThousandSeparator(campaign.insights.impressions)}
                  </div>)}
                  {selectedColumns.includes("clicks") && (<div className="w-[100px] text-right">
                    {formatNumberWithThousandSeparator(campaign.insights.clicks)}
                  </div>)}
                  {selectedColumns.includes("cpm") && (<div className="w-[70px] text-right">{formatCurrency(campaign.insights.cpm)}</div>)}
                  {selectedColumns.includes("ctr") && (<div className="w-[70px] text-right">{formatPercent(campaign.insights.ctr)}</div>)}
                  {selectedColumns.includes("cti") && (<div className="w-[70px] text-right">{formatPercent(campaign.insights.cti)}</div>)}
                  <div className="w-[30px]"></div>
                </div>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {false && <div className="flex justify-end mt-2">
            <div className="items-between flex w-full gap-8 lg:w-fit">
              <div className="hidden items-center gap-2 lg:flex">
                <Label htmlFor="rows-per-page" className="text-sm font-medium">
                  Rows per page
                </Label>
                <Select
                  value={limit.toString()}
                  onValueChange={(value) => handleLimit(Number(value))}
                >
                  <SelectTrigger className="w-20" id="rows-per-page">
                    <SelectValue placeholder={10} />
                  </SelectTrigger>
                  <SelectContent side="top">
                    {[10, 20, 30, 40, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex w-fit items-center justify-center text-sm font-medium">
                Page {page} of {totalPages}
              </div>
              <div className="ml-auto flex items-center gap-2 lg:ml-0">
                <Button
                  variant="outline"
                  className="hidden h-8 w-8 p-0 lg:flex"
                  onClick={(e) => handlePage(e, 1)}
                  disabled={page == 1}
                >
                  <span className="sr-only">Go to first page</span>
                  <ChevronsLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  className="size-8"
                  size="icon"
                  onClick={(e) => handlePage(e, page - 1)}
                  disabled={page == 1}
                >
                  <span className="sr-only">Go to previous page</span>
                  <ChevronLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  className="size-8"
                  size="icon"
                  onClick={(e) => handlePage(e, page + 1)}
                  disabled={totalPages == page}
                >
                  <span className="sr-only">Go to next page</span>
                  <ChevronRightIcon />
                </Button>
                <Button
                  variant="outline"
                  className="hidden size-8 lg:flex"
                  size="icon"
                  onClick={(e) => handlePage(e, totalPages)}
                  disabled={totalPages == page}
                >
                  <span className="sr-only">Go to last page</span>
                  <ChevronsRightIcon />
                </Button>
              </div>
            </div>
          </div>}
        </div >
        <AiModal open={openAiModal} setOpen={setOpenAiModal} selectedCampaigns={selectedAiCampaigns} />
      </div >
    </>
  );
};
