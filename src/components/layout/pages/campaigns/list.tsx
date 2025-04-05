"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, collectLog, formatNumberWithThousandSeparator } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { EditIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useRouter } from "next/navigation"; // For Client

import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignConfig, TagConfig } from "@/lib/types";
import { useApiTag } from "@/lib/hooks/use-api-tag";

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
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const userInfo = keys.userInfo;

  const [tags, setTags] = useState<TagConfig[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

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
        search,
        from,
        to,
      });
      const campaigns = responseData?.campaigns ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* campaigns.sort((a: CampaignConfig, b: CampaignConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
      setTotalPages(totalPages);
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
  }, [adAccountId, gameId, page, search, from, to, workspaceCode]);

  const handlePage = (e: any, type: string) => {
    e.preventDefault();
    let newPage = page;
    if (type == "next") {
      newPage = newPage + 1;
    } else {
      newPage = newPage - 1;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };

  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <Table>
          <TableHeader>
            <TableRow>
              {/* <TableHead>
                <Checkbox aria-label="Select All" />
              </TableHead> */}
              <TableHead>Campaign</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Status</TableHead>
              {/* <TableHead>Budget Remain</TableHead> */}
              <TableHead>Reach</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isErrorCampaign && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}
            {isLoadingCampaign && campaigns.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoadingCampaign && campaigns.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {campaigns.map((campaign, index) => (
              <TableRow key={index}>
                {/* <TableCell>
                  <Checkbox aria-label={`Select ${campaign.campaign}`} />
                </TableCell> */}
                <TableCell className="text-base font-bold">{campaign.campaignName}</TableCell>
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
                <TableCell>{campaign.status}</TableCell>
                {/* <TableCell>{campaign.delivery}</TableCell>
                <TableCell>{campaign.bidStrategy}</TableCell> */}
                {/* <TableCell>{formatCurrency(campaign.budgetRemain)}</TableCell> */}
                <TableCell>{formatNumberWithThousandSeparator(campaign.reach)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={4}>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page == 1 && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "next")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
