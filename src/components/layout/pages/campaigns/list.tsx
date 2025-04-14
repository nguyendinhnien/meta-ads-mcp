"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, collectLog, formatNumberWithThousandSeparator, formatCurrency } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Status, Budget } from "./components";

import {
  EditIcon,
  CopyIcon,
  ExternalLinkIcon,
  ChevronsLeftIcon,
  ChevronLeftIcon,
  ChevronsRightIcon,
  ChevronRightIcon,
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
  const params = new URLSearchParams(searchParams.toString());

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = params.get("country") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const visible = params.get("visible") ?? "";

  const defaultColumns = ["status", "reach", "dailyBudget"];
  const selectedColumns = visible.split(",").filter((col) => col !== "") ?? defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const [tags, setTags] = useState<TagConfig[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [totalChecked, setTotalChecked] = useState<number>(0);

  const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
  const handleCheckboxChange = (campaignCode: string, checked: boolean) => {
    if (campaignCode == "all") {
      // Select all
      if (checked) {
        setSelectedCampaigns(campaigns.map((campaign) => campaign.campaignCode));
        setTotalChecked(totalRecords);
      } else {
        setSelectedCampaigns([]);
        setTotalChecked(0);
      }
    } else {
      if (checked) {
        setSelectedCampaigns((prev) => [...prev, campaignCode]);
        setTotalChecked((prev) => prev + 1);
      } else {
        setSelectedCampaigns((prev) => prev.filter((code) => code !== campaignCode));
        setTotalChecked((prev) => prev - 1);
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
      `https://adsmanager.facebook.com/adsmanager/manage/adsets?act=${adAccountId}&business_id=1067440066604697&global_scope_id=1067440066604697&nav_entry_point=lep_237&selected_campaign_ids=${campaign_platform_id}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`,
      "_blank",
    );
  };

  useEffect(() => {
    if (!userInfo || !adAccountId || !workspaceCode) return;

    const fetchCampaigns = async () => {
      const responseData = await getListCampaigns({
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
      const totalPages = responseData?.totalPages ?? 0;
      const totalRecords = responseData?.totalRecords ?? 0;

      // sort with active
      /* campaigns.sort((a: CampaignConfig, b: CampaignConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
      setTotalPages(totalPages);
      setTotalRecords(totalRecords);
    };
    fetchCampaigns();

    const fetchTags = async () => {
      const responseData = await getListTags({ workspaceCode });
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
  }, [adAccountId, country, gameId, page, search, from, to, workspaceCode]);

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
      <ActionBar
        defaultColumns={defaultColumns}
        totalRecords={totalRecords}
        totalChecked={totalChecked}
      />
      <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
          {/* Make overlay loading */}
          {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}
          <ScrollArea className="w-full rounded-md border">
            <Table className="table-fixedx">
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Checkbox
                      aria-label="Select All"
                      onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                    />
                  </TableHead>
                  <TableHead>
                    {totalRecords > 1 ? `Campaigns (${totalRecords})` : "Campaign"}
                  </TableHead>
                  <TableHead>Action</TableHead>
                  {selectedColumns.includes("status") && <TableHead>Status</TableHead>}
                  <TableHead>Status</TableHead>
                  <TableHead>Budget</TableHead>
                  {/* <TableHead>Daily Budget</TableHead> */}
                  <TableHead>Install</TableHead>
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
                {isLoadingCampaign && campaigns.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10 py-30 text-center">
                      Loading...
                    </TableCell>
                  </TableRow>
                )}

                {!isLoadingCampaign && campaigns.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10 text-center">
                      No data found
                    </TableCell>
                  </TableRow>
                )}

                {campaigns.map((campaign, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Checkbox
                        checked={selectedCampaigns.includes(campaign.campaignCode)}
                        onCheckedChange={(checked) =>
                          handleCheckboxChange(campaign.campaignCode, Boolean(checked))
                        }
                      />
                    </TableCell>
                    <TableCell className="w-20% text-base font-bold">
                      {campaign.campaignName}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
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
                      </div>
                    </TableCell>
                    <TableCell><Status status={campaign.status}></Status></TableCell>
                    <TableCell>{campaign.dailyBudget > 0 ? "Campaign" : "Adset"} {campaign.dailyBudget > 0 && <Budget budget={formatCurrency(campaign.dailyBudget)} />}</TableCell>
                    <TableCell>{campaign.insights.MobileAppInstall ?? 0}</TableCell>
                    <TableCell>{campaign.insights.Cpc ?? 0}</TableCell>
                    <TableCell>{campaign.insights.Spend > 0 && formatCurrency(campaign.insights.Spend)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.Reach)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.Impressions)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.OutboundClick)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.Cpm)}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.insights.Ctr)}</TableCell>
                    <TableCell>?</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <div className="flex justify-end">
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
