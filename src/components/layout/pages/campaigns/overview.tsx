"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { collectLog, formatNumberWithThousandSeparator, formatCurrency } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { SkeletonOverviewLoading } from "./SkeletonOverviewLoading";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation"; // For Client

import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignConfig, TagConfig } from "@/lib/types";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { ActionBar } from "./action-bar";

export const OverviewCampaigns = ({ handleChangeView }: { handleChangeView: (value: string) => void }) => {
  const { keys } = useKeys();
  const router = useRouter();

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getOverviewCampaigns,
  } = useApiCampaign();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const visible = params.get("visible") ?? "";
  const country = params.get("country") ?? "";
  const defaultColumns = ["status", "reach", "dailyBudget"];
  const selectedColumns = visible.split(",").filter((col) => col !== "") ?? defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [overviewData, setOverviewData] = useState<any>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);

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
  const handleViewGame = (gameId?: string, country?: string) => {

    handleChangeView("list");
    /* setTimeout(() => {
      handleChangeView("list");
    }, 500); */

    setTimeout(() => {
      const url = new URL(window.location.href);
      if (gameId) {
        url.searchParams.set("gameId", gameId);
      }
      if (country) {
        url.searchParams.set("country", country);
      }
      window.history.pushState({}, "", url.toString());
    }, 500);


  };

  // Store getOverviewCampaigns in a ref to prevent it from causing infinite loops
  const getOverviewCampaignsRef = useRef(getOverviewCampaigns);

  // Update the ref when getOverviewCampaigns changes
  useEffect(() => {
    getOverviewCampaignsRef.current = getOverviewCampaigns;
  }, [getOverviewCampaigns]);

  useEffect(() => {
    if (!userInfo || !adAccountId || !workspaceCode) return;

    const fetchOverview = async () => {
      const responseData = await getOverviewCampaignsRef.current({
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
      const overviewData = responseData?.records ?? [];
      setOverviewData(overviewData);
      // setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
      // setTotalPages(totalPages);
      // setTotalRecords(totalRecords);
    };
    fetchOverview();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "OVERVIEW_CAMPAIGN",
      adAccountId,
    });
  }, [adAccountId, gameId, page, search, from, to, workspaceCode, limit, userInfo, country]);

  console.log(overviewData);

  const campaignData = [
    {
      app: "Pusoy",
      audiences: [
        { name: "Indo", activeCampaigns: 50, budget: "$5,000", installs: 1200, spend: "$4,500" },
        { name: "China", activeCampaigns: 30, budget: "$3,500", installs: 850, spend: "$3,200" },
        { name: "Turkey", activeCampaigns: 5, budget: "$1,000", installs: 300, spend: "$950" },
      ],
    },
    {
      app: "Tongits",
      audiences: [
        {
          name: "Philippines",
          activeCampaigns: 100,
          budget: "$8,000",
          installs: 2500,
          spend: "$7,800",
        },
        { name: "Vietnam", activeCampaigns: 2, budget: "$500", installs: 120, spend: "$480" },
      ],
    },
  ];

  return (
    <>
      {/* <ActionBar
        defaultColumns={defaultColumns}
        totalRecords={totalRecords}
        totalChecked={totalChecked}
      /> */}
      <div className="mx-4 mb-4">
        <Card className="w-full shadow-md">
          <CardHeader className="bg-slate-50x border-b">
            <CardTitle className="text-lg font-medium">Overview</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingCampaign && (
              <SkeletonOverviewLoading />
            )}
            {overviewData.map((appGroup: any, index: number) => (
              <div key={appGroup.appNameID} className="p-0">
                <div className="p-4">
                  <h3 className="mb-3 text-base font-semibold"><Button onClick={() => handleViewGame(appGroup.appNameID)} variant="link" className="text-blue-500 uppercase pl-2">{appGroup.appName}</Button></h3>

                  {/* Column Headers */}
                  <div className="mb-2 grid grid-cols-6 gap-2 px-2 text-sm font-medium text-slate-600">
                    <div>Country</div>
                    <div>Campaigns</div>
                    <div>Spend</div>
                    <div>Installs</div>
                    <div>Reach</div>
                    <div>Impressions</div>
                  </div>

                  <div className="space-y-2">
                    {appGroup.items.map((it: any) => (
                      <div
                        key={`${appGroup.appNameID}-${it.country}`}
                        className="grid grid-cols-6 items-center gap-2 rounded bg-slate-50 px-2 py-2 text-sm"
                      >
                        <div>
                          <Button onClick={() => handleViewGame(appGroup.appNameID, it.country_code)} variant="outline" className="text-blue-500">{it.country}</Button>
                        </div>
                        <div className="font-medium"><Button onClick={() => handleViewGame(appGroup.appNameID, appGroup.country_code)} variant="ghost" className="text-blue-500">{it.total_active} / {it.total}</Button></div>
                        <div>{formatCurrency(it.total_spend)}</div>
                        <div>{formatNumberWithThousandSeparator(it.total_installs)}</div>
                        <div>{formatNumberWithThousandSeparator(it.total_reach)}</div>
                        <div>{formatNumberWithThousandSeparator(it.total_impressions)}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {index < campaignData.length - 1 && <Separator />}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
};
