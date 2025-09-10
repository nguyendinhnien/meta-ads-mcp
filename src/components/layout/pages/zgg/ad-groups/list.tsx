"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumberWithThousandSeparator, formatCurrencyUSD, formatDateTime } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { Budget } from "@/components/layout/pages/zgg/common/components";
import { SkeletonOverviewLoading } from "@/components/layout/pages/zgg/common/SkeletonOverviewLoading";
import { PopupCampaign } from '@/components/layout/pages/zgg/popup-campaign/popup-create';
import { CircleIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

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

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { TagConfig } from "@/lib/types";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { ActionBar } from "./action-bar";
import { GoogleAdGroupData } from "@/lib/types-gg";

export const ListAdGroups = () => {
  const { keys } = useKeys();
  const router = useRouter();
  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListGGAdGroups,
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
  const campaignId = params.get("campaignId") ?? "";

  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";

  // const defaultColumns = ["status", "dailyBudget", "install"];
  const defaultColumns = ["dailyBudget", "install"];
  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const [tags, setTags] = useState<TagConfig[]>([]);
  const [adGroups, setAdGroups] = useState<GoogleAdGroupData[]>([]);
  const [adGroupIds, setAdGroupIds] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  const [currentEditAdGroup, setCurrentEditAdGroup] = useState<GoogleAdGroupData | undefined>(undefined);
  const [openPopupUpdateCampaign, setOpenPopupUpdateCampaign] = useState<boolean>(false);

  const [selectedAdGroupIds, setSelectedAdGroupIds] = useState<string[]>([]);
  // const [totalChecked, setTotalChecked] = useState<number>(0);
  const handleCheckboxChange = (adGroupId: string, checked: boolean) => {
    if (adGroupId == "all") {
      // Select all
      if (checked) {
        // setSelectedCampaignIds(adGroups.map((adGroup) => adGroup.adGroupId));
        setSelectedAdGroupIds(adGroupIds);
        // setTotalChecked(totalRecords);
      } else {
        setSelectedAdGroupIds([]);
        // setTotalChecked(0);
      }
    } else {
      if (checked) {
        setSelectedAdGroupIds((prev) => [...prev, adGroupId]);
        // setTotalChecked((prev) => prev + 1);
      } else {
        setSelectedAdGroupIds((prev) => prev.filter((code) => code !== adGroupId));
        // setTotalChecked((prev) => prev - 1);
      }
    }
  };

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);

  const handleClone = (campaignCode: string) => {
    console.log("handleClone");
  };
  const handleEdit = (adGroup: GoogleAdGroupData) => {
    // setCurrentEditAdGroup(adGroup);
    router.push(
      `/gg/ad-assets/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}&campaignId=${campaignId}&adGroupId=${adGroup.id}`,
    );
  };

  const fetchAdGroups = async () => {
    const responseData = await getListGGAdGroupsRef.current({
      workspaceCode,
      adAccountId,
      campaignId,
      page,
      limit,
    });
    const adGroups = responseData?.adGroups ?? [];
    const ids = responseData?.ids ?? [];
    const totalPages = responseData?.totalPages ?? 0;
    const totalRecords = responseData?.totalRecords ?? 0;

    console.log(responseData);
    // sort with active
    /* adGroups.sort((a: GoogleAdGroupData, b: GoogleAdGroupData) =>
      a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
    ); */
    setAdGroups(adGroups); //(adGroups.filter((adGroup: GoogleAdGroupData) => adGroup.isActive));
    setAdGroupIds(ids);
    setTotalPages(totalPages);
    setTotalRecords(totalRecords);
  };

  // Store getListCampaigns in a ref to prevent it from causing infinite loops
  const getListGGAdGroupsRef = useRef(getListGGAdGroups);
  const getListTagsRef = useRef(getListTags);

  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListGGAdGroupsRef.current = getListGGAdGroups;
    getListTagsRef.current = getListTags;
  }, [getListGGAdGroups, getListTags]);

  useEffect(() => {
    // if (!userInfo || !adAccountId || !workspaceCode) return;
    fetchAdGroups();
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
    // }, [page, limit]); // use once
  }, [adAccountId, campaignId, page, search, from, to, workspaceCode, limit]);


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
    window.history.pushState({}, "", url.toString());
  }, [campaignId, page, search, from, to, workspaceCode, limit, selectedColumns]);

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
      {/* {currentEditAdGroup != undefined && (
        <PopupCampaign
          open={currentEditAdGroup != undefined}
          action={"update"}
          setOpen={(isOpen) => setCurrentEditAdGroup(undefined)}
          refreshCampaignList={fetchAdGroups}
          currentAdGroup={currentEditAdGroup}
        />
      )} */}
      <ActionBar
        defaultColumns={defaultColumns}
        totalRecords={totalRecords}
        // handleUpdateBulkEdit={handleUpdateBulkEdit}
        // openBulkSection={openBulkSection}
        // setOpenBulkSection={setOpenBulkSection}
        // showConfirmTurn={showConfirmTurn}
        // setShowConfirmTurn={setShowConfirmTurn}
        selectedAdGroupIds={selectedAdGroupIds}
        refreshCampaignList={fetchAdGroups}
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
                    <div className="w-[20px] text-center">
                      <Checkbox
                        aria-label="Select All"
                        checked={selectedAdGroupIds.length == totalRecords && totalRecords > 0}
                        onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                      /></div>
                  </TableHead>
                  <TableHead>
                    <div className="w-[400px]">
                      {totalRecords > 1 ? `Ad Groups (${totalRecords})` : "Ad Group"}</div>
                  </TableHead>
                  <TableHead></TableHead>
                  <TableHead>Headlines</TableHead>
                  <TableHead>Descriptions</TableHead>
                  <TableHead>Images</TableHead>
                  <TableHead>Youtube Videos</TableHead>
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

                {adGroups.map((adGroup, index) => (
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
                    <TableCell className="text-primaryX text-base cursor-pointer" onClick={() => handleEdit(adGroup)}>
                      <div className="flex items-center space-x-2">
                        <CircleIcon
                          className={"text-" + (adGroup.status == "PAUSED" ? "yellow" : (adGroup.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                          style={{ width: '0.5rem', height: '0.5rem' }}
                        />
                        <span>{adGroup.adGroupName}</span>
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
                            {/* <DropdownMenuItem onClick={() => handleClone(campaign.campaignCode)}>
                              <CopyIcon />
                              <span>Duplicate</span>
                            </DropdownMenuItem> */}
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell>{adGroup.ad.headlines?.length}</TableCell>
                    <TableCell>{adGroup.ad.descriptions?.length}</TableCell>
                    <TableCell>{adGroup.ad.images?.length}</TableCell>
                    <TableCell>{adGroup.ad.youtubeVideos?.length}</TableCell>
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
