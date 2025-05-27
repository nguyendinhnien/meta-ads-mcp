"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { collectLog, formatNumberWithThousandSeparator, formatCurrency, formatDateTime, formatPercent } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { Status, Budget } from "./components";
import { SkeletonOverviewLoading } from "./SkeletonOverviewLoading";
import getUnicodeFlagIcon from "country-flag-icons/unicode";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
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

export const ListCampaigns = () => {
  const { keys } = useKeys();
  const router = useRouter();

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListCampaigns,
  } = useApiCampaign();
  const { isLoading: isLoadingTag, isError: isErrorTag, getListTags } = useApiTag();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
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

  const defaultColumns = ["status", "dailyBudget", "install"];
  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;
  // const countries = keys.countries;
  // const workspace = keys.workspace;

  const [tags, setTags] = useState<TagConfig[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [campaignIds, setCampaignIds] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);


  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);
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
      const campaigns = responseData?.campaigns ?? [];
      const ids = responseData?.ids ?? [];
      const totalPages = responseData?.totalPages ?? 0;
      const totalRecords = responseData?.totalRecords ?? 0;

      // sort with active
      /* campaigns.sort((a: CampaignConfig, b: CampaignConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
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
  }, [adAccountId, country, gameId, page, search, from, to, workspaceCode, limit, userInfo]);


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
  }, [adAccountId, country, gameId, page, search, from, to, workspaceCode, limit, userInfo, selectedColumns]);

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
      <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
          {/* Make overlay loading */}
          {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}
          <ScrollArea className="w-full rounded-md border pb-2 h-[550px]">
            <Table className="table-fixedx">
              <TableHeader>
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
                  {selectedColumns.includes("dailyBudget") && <TableHead className="py-1">Daily Budget</TableHead>}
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
              </TableHeader>
              <TableBody>
                {isErrorCampaign && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10 text-center">
                      Error fetching data
                    </TableCell>
                  </TableRow>
                )}
                {(isLoadingCampaign && campaigns.length == 0) && (
                  <TableRow>
                    <TableCell colSpan={15} className="">
                      <SkeletonOverviewLoading />
                    </TableCell>
                  </TableRow>
                )}

                {!isLoadingCampaign && campaigns.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10">
                      No data found
                    </TableCell>
                  </TableRow>
                )}

                {campaigns.map((campaign, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div className="w-[40px] text-center">
                        <Checkbox
                          className="bg-secondary/10"
                          checked={selectedCampaignIds.includes(campaign.campaignPlatformId)}
                          onCheckedChange={(checked) =>
                            handleCheckboxChange(campaign.campaignPlatformId, Boolean(checked))
                          }
                        /></div>
                    </TableCell>
                    <TableCell className="text-primaryX text-base cursor-pointer truncate" onClick={() => handleEdit(campaign.campaignCode)}>

                      {getUnicodeFlagIcon(campaign.campaignNameObj.country.toUpperCase())}
                      {campaign.campaignName}
                      <div className="text-xs text-muted-foreground">
                        Start date: {formatDateTime(campaign.startTime, true)} - End date: {formatDateTime(campaign.endTime, true)}
                      </div>
                    </TableCell>
                    <TableCell>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant={"outline"}>
                            <EllipsisVerticalIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => handleEdit(campaign.campaignCode)}>
                              <EditIcon />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleClone(campaign.campaignCode)}>
                              <CopyIcon />
                              <span>Duplicate</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleViewFacebook(campaign.campaignPlatformId)} >
                              <ExternalLinkIcon />
                              <span>View on FB</span>
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {false && <div className="flex space-x-2">
                        {campaign.campaignPlatformId && (
                          <Button
                            onClick={() => handleEdit(campaign.campaignCode)}
                            variant="outline"
                            size="sm"
                          >
                            <EditIcon />
                          </Button>
                        )}
                        {campaign.campaignPlatformId && (
                          <Button
                            onClick={() => handleClone(campaign.campaignCode)}
                            variant="outline"
                            size="sm"
                          >
                            <CopyIcon />
                          </Button>
                        )}

                        {campaign.campaignPlatformId && (
                          <Button
                            onClick={() => handleViewFacebook(campaign.campaignPlatformId)}
                            variant="outline"
                            size="sm"
                          >
                            <ExternalLinkIcon />
                          </Button>
                        )}
                      </div>}
                    </TableCell>
                    <TableCell>{formatDateTime(campaign.updatedTime)}</TableCell>
                    {selectedColumns.includes("status") && <TableCell><Status status={campaign.status}></Status></TableCell>}
                    {selectedColumns.includes("dailyBudget") && <TableCell>{campaign.dailyBudget > 0 ? "Campaign" : "Adset"} {campaign.dailyBudget > 0 && <Budget budget={formatCurrency(campaign.dailyBudget)} />}</TableCell>}
                    {selectedColumns.includes("install") && <TableCell>{campaign.insights.installs ?? 0}</TableCell>}
                    <TableCell>{formatCurrency(campaign.insights.cpi)}</TableCell>
                    <TableCell>{campaign.insights.spend > 0 && formatCurrency(campaign.insights.spend)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.reach)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.impressions)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.clicks)}</TableCell>
                    <TableCell>{formatCurrency(campaign.insights.cpm)}</TableCell>
                    <TableCell>{formatPercent(campaign.insights.ctr)}</TableCell>
                    <TableCell>{formatPercent(campaign.insights.cti)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
        </div>
      </div>
    </>
  );
};
