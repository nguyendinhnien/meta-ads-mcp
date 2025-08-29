"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { collectLog, formatNumberWithThousandSeparator, formatCurrencyUSD, formatDateTime } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { Status, Budget } from "./components";
import { SkeletonOverviewLoading } from "./SkeletonOverviewLoading";
import { PopupCampaign } from '@/components/layout/pages/zgg/popup-campaign/popup-create';
import getUnicodeFlagIcon from "country-flag-icons/unicode";
import { CircleIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

import {
  PlusIcon,
  EditIcon,
  CopyIcon,
  ExternalLinkIcon,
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

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { GGCampaignConfig, TagConfig } from "@/lib/types";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { ActionBar } from "./action-bar";
import { GoogleCampaignData } from "@/lib/types-gg";

export const ListCampaigns = () => {
  const { keys } = useKeys();
  const router = useRouter();
  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListGGCampaigns,
  } = useApiGGCampaign();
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

  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";

  // const defaultColumns = ["status", "dailyBudget", "install"];
  const defaultColumns = ["dailyBudget", "install"];
  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const [tags, setTags] = useState<TagConfig[]>([]);
  const [campaigns, setCampaigns] = useState<GoogleCampaignData[]>([]);
  const [campaignIds, setCampaignIds] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  const [currentEditCampaign, setCurrentEditCampaign] = useState<GoogleCampaignData | undefined>(undefined);
  const [openPopupUpdateCampaign, setOpenPopupUpdateCampaign] = useState<boolean>(false);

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
    console.log("handleClone");
  };
  const handleEdit = (campaign: GoogleCampaignData) => {
    setCurrentEditCampaign(campaign);
  };

  const fetchCampaigns = async () => {
    const responseData = await getListGGCampaignsRef.current({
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

    console.log(responseData);
    // sort with active
    /* campaigns.sort((a: GGCampaignConfig, b: GGCampaignConfig) =>
      a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
    ); */
    setCampaigns(campaigns); //(campaigns.filter((campaign: GGCampaignConfig) => campaign.isActive));
    setCampaignIds(ids);
    setTotalPages(totalPages);
    setTotalRecords(totalRecords);
  };

  // Store getListCampaigns in a ref to prevent it from causing infinite loops
  const getListGGCampaignsRef = useRef(getListGGCampaigns);
  const getListTagsRef = useRef(getListTags);

  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListGGCampaignsRef.current = getListGGCampaigns;
    getListTagsRef.current = getListTags;
  }, [getListGGCampaigns, getListTags]);

  useEffect(() => {
    // if (!userInfo || !adAccountId || !workspaceCode) return;
    fetchCampaigns();
    console.log("FETCHED");

    const fetchTags = async () => {
      const responseData = await getListTagsRef.current({ workspaceCode });
      const tags = responseData?.tags ?? [];

      setTags(tags);
    };
    fetchTags();

    // Collection logs
    // collectLog({
    //   userCode: userInfo.userCode,
    //   log_action: "LIST_CAMPAIGN",
    //   adAccountId,
    // });
  }, [page, limit]); // use once
  // }, [adAccountId, country, gameId, page, search, from, to, workspaceCode, limit, userInfo]);


  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    url.searchParams.set("search", search);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("country", country);
    url.searchParams.set("gameId", gameId);
    url.searchParams.set("workspaceCode", workspaceCode);
    url.searchParams.set("visible", selectedColumns.join(","));
    url.searchParams.set("limit", limit.toString());
    window.history.pushState({}, "", url.toString());
  }, [country, gameId, page, search, from, to, workspaceCode, limit, userInfo, selectedColumns]);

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
    <>
      {currentEditCampaign != undefined && (
        <PopupCampaign
          open={currentEditCampaign != undefined}
          action={"update"}
          setOpen={(isOpen) => setCurrentEditCampaign(undefined)}
          refreshCampaignList={fetchCampaigns}
          currentCampaign={currentEditCampaign}
        />
      )}
      <ActionBar
        defaultColumns={defaultColumns}
        totalRecords={totalRecords}
        // handleUpdateBulkEdit={handleUpdateBulkEdit}
        // openBulkSection={openBulkSection}
        // setOpenBulkSection={setOpenBulkSection}
        // showConfirmTurn={showConfirmTurn}
        // setShowConfirmTurn={setShowConfirmTurn}
        selectedCampaignIds={selectedCampaignIds}
        refreshCampaignList={fetchCampaigns}
      />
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
                    <div className="w-[40px] text-center">
                      <Checkbox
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
                          checked={selectedCampaignIds.includes(campaign.appStore)}
                          onCheckedChange={(checked) =>
                            handleCheckboxChange(campaign.appStore, Boolean(checked))
                          }
                        /></div>
                    </TableCell>
                    <TableCell className="text-primaryX text-base cursor-pointer" onClick={() => handleEdit(campaign)}>
                      {/* {getUnicodeFlagIcon(campaign.campaignNameObj.country.toUpperCase())} */}

                      <div className="flex items-center space-x-2">
                        <CircleIcon
                          className={"text-" + (campaign.status == "PAUSED" ? "yellow" : (campaign.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                          style={{ width: '0.5rem', height: '0.5rem' }}
                        />
                        <span>{campaign.name}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Start date: {formatDateTime(campaign.startTime, true)} - End date: {formatDateTime(campaign.endTime, true)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant={"outline"}>
                            Action <ChevronDownIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => handleEdit(campaign)}>
                              <EditIcon />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            {/* <DropdownMenuItem onClick={() => handleClone(campaign.campaignCode)}>
                              <CopyIcon />
                              <span>Duplicate</span>
                            </DropdownMenuItem> */}
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {false && <div className="flex space-x-2">
                        {campaign.appStore && (
                          <Button
                            onClick={() => handleEdit(campaign)}
                            variant="outline"
                            size="sm"
                          >
                            <EditIcon />
                          </Button>
                        )}
                        {/* {campaign.appStore && (
                          <Button
                            onClick={() => handleClone(campaign.campaignCode)}
                            variant="outline"
                            size="sm"
                          >
                            <CopyIcon />
                          </Button>
                        )} */}
                      </div>}
                    </TableCell>
                    {/* <TableCell>{formatDateTime(campaign.updatedTime)}</TableCell> */}
                    <TableCell>-</TableCell>
                    {selectedColumns.includes("status") && <TableCell><Status status={campaign.status}></Status></TableCell>}
                    {/* {selectedColumns.includes("dailyBudget") && <TableCell>{campaign.dailyBudget > 0 ? "Campaign" : "Adset"} {campaign.dailyBudget > 0 && <Budget budget={formatCurrencyUSD(campaign.dailyBudget)} />}</TableCell>} */}
                    {selectedColumns.includes("dailyBudget") && <TableCell>{Number(campaign.campaignBudget.amountMicros) > 0 && <Budget budget={formatCurrencyUSD(Number(campaign.campaignBudget.amountMicros) / 1000000, true, "en-US", currencyCode)} />}</TableCell>}
                    {selectedColumns.includes("install") && <TableCell>-</TableCell>}
                    {/* {selectedColumns.includes("install") && <TableCell>{campaign.insights?.installs ?? 0}</TableCell>}
                    <TableCell>{campaign.insights?.cpc ?? 0}</TableCell>
                    <TableCell>{campaign.insights?.spend > 0 && formatCurrencyUSD(campaign.insights?.spend ?? "-")}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights?.reach ?? "-")}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights?.impressions ?? "-")}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights?.clicks ?? "-")}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights?.cpm ?? "-")}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights?.ctr ?? "-")}</TableCell>
                    <TableCell>?</TableCell> */}

                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>-</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <div className="flex justify-end mt-2">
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
          </div>
        </div>
      </div>
    </>
  );
};
