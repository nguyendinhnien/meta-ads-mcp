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

export const OverviewCampaigns = () => {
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
  const visible = params.get("visible") ?? "";
  const country = params.get("country") ?? "";
  const defaultColumns = ["status", "reach", "dailyBudget"];
  const selectedColumns = visible.split(",").filter((col) => col !== "") ?? defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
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

  // Store getListCampaigns in a ref to prevent it from causing infinite loops
  const getListCampaignsRef = useRef(getListCampaigns);

  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
  }, [getListCampaigns]);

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

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "OVERVIEW_CAMPAIGN",
      adAccountId,
    });
  }, [adAccountId, gameId, page, search, from, to, workspaceCode, limit, userInfo, country]);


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
            {campaignData.map((appGroup, index) => (
              <div key={appGroup.app} className="p-0">
                <div className="p-4">
                  <h3 className="mb-3 text-base font-semibold"><a href="#" className="text-blue-500 uppercase ml-2">{appGroup.app}</a></h3>

                  {/* Column Headers */}
                  <div className="mb-2 grid grid-cols-5 gap-2 px-2 text-sm font-medium text-slate-600">
                    <div>Country</div>
                    <div>Active Campaigns</div>
                    <div>Budget</div>
                    <div>Installs</div>
                    <div>Spend</div>
                  </div>

                  <div className="space-y-2">
                    {appGroup.audiences.map((audience) => (
                      <div
                        key={audience.name}
                        className="grid grid-cols-5 items-center gap-2 rounded bg-slate-50 px-2 py-2 text-sm"
                      >
                        <div>
                          <Button variant="outline" className="text-blue-500">{audience.name}</Button>

                        </div>
                        <div className="font-medium"><Button variant="ghost" className="text-blue-500">{audience.activeCampaigns}</Button></div>
                        <div>{audience.budget}</div>
                        <div>{audience.installs}</div>
                        <div>{audience.spend}</div>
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
