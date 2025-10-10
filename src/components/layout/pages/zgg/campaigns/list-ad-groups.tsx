"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumberWithThousandSeparator, formatCurrencyUSD, formatDateTime, formatGoogleStatus } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { SkeletonOverviewLoading } from "@/components/layout/pages/zgg/common/SkeletonOverviewLoading";
import { Budget } from "@/components/layout/pages/zgg/common/components";
import { CircleIcon, CopyIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import {
  EditIcon,
  ChevronsLeftIcon,
  ChevronLeftIcon,
  ChevronsRightIcon,
  ChevronRightIcon,
  ChevronDownIcon,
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

import { ActionBar } from "./action-bar";
import { GoogleAdGroupData, GoogleCampaignData } from "@/lib/types-gg";
import { TagConfig } from "@/lib/types";
import { CloneAdGroupPopup } from "./popup-clone-ad-group/CloneAdGroupPopup";

interface ListAdGroupsProps {
  adGroups: GoogleAdGroupData[];
  adGroupIds: string[];
  totalPages: number;
  totalRecords: number;
  selectedAdGroupIds: string[];
  tags: TagConfig[];
  campaigns: GoogleCampaignData[];
  isLoading: boolean;
  isError: boolean;
  onCheckboxChange: (adGroupId: string, checked: boolean) => void;
  onRefresh: () => void;
  onAdGroupSelectAndViewAdAssets: (adGroupId: string) => void;
  onEditAdGroup: (adGroup: GoogleAdGroupData) => void;
}

export const ListAdGroups = ({
  adGroups,
  adGroupIds,
  totalPages,
  totalRecords,
  selectedAdGroupIds,
  tags,
  campaigns,
  isLoading: isLoadingCampaign,
  isError: isErrorCampaign,
  onCheckboxChange: handleCheckboxChange,
  onRefresh: fetchAdGroups,
  onAdGroupSelectAndViewAdAssets,
  onEditAdGroup,
}: ListAdGroupsProps) => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  const [clonePopupOpen, setClonePopupOpen] = useState(false);
  const [selectedAdGroupForClone, setSelectedAdGroupForClone] = useState<GoogleAdGroupData | null>(null);

  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const visible = params.get("visible") ?? "";
  const campaignId = params.get("campaignId") ?? "";

  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";

  // const defaultColumns = ["status", "dailyBudget", "install"];
  const defaultColumns = ["dailyBudget", "bidding", "install"];
  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);

  const handleClone = (adGroup: GoogleAdGroupData) => {
    setSelectedAdGroupForClone(adGroup);
    setClonePopupOpen(true);
  };
  const handleEdit = (adGroup: GoogleAdGroupData) => {
    onEditAdGroup(adGroup);
  };

  const handleViewAdAssets = (adGroup: GoogleAdGroupData) => {
    onAdGroupSelectAndViewAdAssets(adGroup.id);
  };

  // Helper function to find parent campaign for an ad group
  const findParentCampaign = (adGroupId: string): GoogleCampaignData | undefined => {
    return campaigns.find(campaign =>
      campaign.adGroups?.some(adGroup => adGroup.id === adGroupId)
    );
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    url.searchParams.set("search", search);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("campaignId", campaignId);
    url.searchParams.set("workspaceCode", workspaceCode);
    url.searchParams.set("visible", selectedColumns.join(","));
    url.searchParams.set("limit", limit.toString());
    url.searchParams.set("adGroupIds", selectedAdGroupIds.join(","));
    window.history.pushState({}, "", url.toString());
  }, [campaignId, page, search, from, to, workspaceCode, limit, selectedColumns, selectedAdGroupIds]);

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

  return (
    <TooltipProvider>
      <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
          {/* Make overlay loading */}
          {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}
          <ScrollArea className="w-full rounded-md border pb-2">
            <Table className="table-fixedx">
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <div className="w-[20px] text-center">
                      <Checkbox
                        aria-label="Select All"
                        checked={selectedAdGroupIds.length == adGroups.length && adGroups.length > 0}
                        onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                      /></div>
                  </TableHead>
                  <TableHead>
                    <div className="w-[400px]">
                      {totalRecords > 1 ? `Ad Groups (${totalRecords})` : "Ad Group"}</div>
                  </TableHead>
                  <TableHead></TableHead>
                  {/* <TableHead>
                    <div className="w-[400px]">
                      Campaign</div>
                  </TableHead> */}
                  <TableHead>Eligibility</TableHead>
                  {selectedColumns.includes("bidding") && <TableHead className="py-1">Bidding</TableHead>}
                  {selectedColumns.includes("install") && <TableHead><div className="flex flex-nowrap"><a href="#">Installs</a> {/* <ChevronDownIcon /> */}</div></TableHead>}
                  <TableHead>Impression</TableHead>
                  <TableHead>Spend</TableHead>
                  <TableHead>CPI</TableHead>
                  <TableHead>CTR</TableHead>
                  <TableHead>CPM</TableHead>
                  <TableHead>Click</TableHead>
                  <TableHead>Last updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isErrorCampaign && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10 text-center">
                      Error fetching data
                    </TableCell>
                  </TableRow>
                )}
                {(isLoadingCampaign && adGroups.length == 0) && (
                  <TableRow>
                    <TableCell colSpan={15} className="">
                      <SkeletonOverviewLoading />
                    </TableCell>
                  </TableRow>
                )}

                {!isLoadingCampaign && adGroups.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10">
                      No data found
                    </TableCell>
                  </TableRow>
                )}

                {adGroups.map((adGroup, index) => {
                  const parentCampaign = findParentCampaign(adGroup.id);
                  return (  
                  <TableRow key={index}>
                    <TableCell>
                      <div className="w-[20px] text-center">
                        <Checkbox
                          checked={selectedAdGroupIds.includes(adGroup.id)}
                          onCheckedChange={(checked) =>
                            handleCheckboxChange(adGroup.id, Boolean(checked))
                          }
                        /></div>
                    </TableCell>
                    <TableCell className="text-primaryX text-base cursor-pointer" onClick={() => handleViewAdAssets(adGroup)}>
                      <div className="flex items-center space-x-2">
                        <CircleIcon
                          className={"text-" + (adGroup.status == "PAUSED" ? "yellow" : (adGroup.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                          style={{ width: '0.5rem', height: '0.5rem' }}
                        />
                        <span>{adGroup.adGroupName}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                          {/* {adGroup.ad.headlines?.length} headlines • {adGroup.ad.descriptions?.length} descriptions • {adGroup.ad.images?.length} images • {adGroup.ad.youtubeVideos?.length} videos */}
                          {parentCampaign?.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant={"ghost"}>
                            <ChevronDownIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => handleEdit(adGroup)}>
                              <EditIcon />
                              <span>Edit</span>
                            </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleClone(adGroup)}>
                              <CopyIcon />
                              <span>Duplicate</span>
                              </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                      {/* <TableCell>{parentCampaign?.name}</TableCell> */}
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="text-xs text-muted-foreground cursor-help">
                            {formatGoogleStatus(adGroup.primaryStatus)}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{formatGoogleStatus(adGroup.primaryStatusReasons)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                      {selectedColumns.includes("bidding") && <TableCell>{(() => {
                      return parentCampaign && Number(parentCampaign.targetCpaMicros) > 0 ?
                        <Budget budget={formatCurrencyUSD(Number(parentCampaign.targetCpaMicros) / 1000000, true, "en-US", currencyCode)} /> :
                        null;
                    })()}</TableCell>}
                    {selectedColumns.includes("install") && <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.conversions ?? 0)}</TableCell>}
                    <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.impressions ?? 0)}</TableCell>
                    <TableCell>{(adGroup.metrics?.cost ?? 0 > 0) && formatCurrencyUSD(adGroup.metrics?.cost ?? 0)}</TableCell>
                    <TableCell>{adGroup.metrics?.costPerConversion ?? 0}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.ctr ?? 0)}</TableCell>
                    <TableCell>
                      {(adGroup.metrics?.impressions ?? 0 > 0) && formatNumberWithThousandSeparator(adGroup.metrics?.cost ?? 0 / (adGroup.metrics?.impressions ?? 0))}
                    </TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.clicks ?? 0)}</TableCell>
                    <TableCell>{adGroup.lastUpdated}</TableCell>
                  </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      {/* Clone Ad Group Popup */}
      {selectedAdGroupForClone && (
        <CloneAdGroupPopup
          open={clonePopupOpen}
          onOpenChange={setClonePopupOpen}
          originalAdGroup={selectedAdGroupForClone}
        />
      )}
    </TooltipProvider>
  );
};
