"use client";
import { collectLog, formatNumberWithThousandSeparator, formatCurrency, formatPercent } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { SkeletonOverviewLoading } from "./SkeletonOverviewLoading";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useRouter } from "next/navigation"; // For Client
import getUnicodeFlagIcon from "country-flag-icons/unicode";

import { useApiCampaign } from "@/lib/hooks/use-api-campaign";

export const OverviewCampaigns = ({ handleChangeView }: { handleChangeView: (value: string) => void }) => {
  const { keys } = useKeys();

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getOverviewCampaigns,
  } = useApiCampaign();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();

  const userInfo = keys.userInfo;

  const [overviewData, setOverviewData] = useState<any>([]);


  const handleViewGame = (gameId?: string, country?: string) => {

    handleChangeView("list");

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
    if (!userInfo || !adAccountId || !workspaceCode || !from) return;

    const fetchOverview = async () => {
      const responseData = await getOverviewCampaignsRef.current({
        workspaceCode,
        adAccountId,
        gameId,
        search,
        country,
        from,
        to,
      });
      if (responseData?.error) {
        // Force logout if error
        document.location.href = "/login";
        return;
      }
      const overviewData = responseData?.records ?? [];
      setOverviewData(overviewData);
    };
    fetchOverview();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "OVERVIEW_CAMPAIGN",
      adAccountId,
    });
  }, [adAccountId, gameId, search, from, to, workspaceCode, userInfo, country]);

  return (
    <>

      <div className="mx-4 mb-4">
        <Card className="w-full shadow-md">
          {/* <CardHeader className="bg-slate-50x border-b">
            <CardTitle className="text-lg font-medium">Overview</CardTitle>
          </CardHeader> */}
          <CardContent className="p-0">
            {isLoadingCampaign && (
              <SkeletonOverviewLoading />
            )}
            {!overviewData.length && !isLoadingCampaign && (
              <div className="flex h-32 items-center justify-center">
                <div className="text-center">
                  <h3 className="text-lg font-semibold">No data available</h3>
                  <p className="text-sm text-slate-500">Please check your filters or try again later.</p>
                </div>
              </div>
            )}
            {overviewData.map((appGroup: any, index: number) => (
              <div key={appGroup.appNameID} className="p-2">
                <div className="p-2 border-1 rounded-lg mb-4 last:mb-0 min-w-[800px]">
                  <h3 className="mb-3 text-base font-semibold"><Button onClick={() => handleViewGame(appGroup.appNameID)} variant="link" className="text-primary font-bold uppercase pl-2">{appGroup.appName}</Button></h3>

                  {/* Column Headers */}
                  <div className="mb-2 grid grid-cols-7 gap-2 px-2 text-sm font-medium text-slate-600">
                    <div >Country</div>
                    <div>Campaigns</div>
                    <div>Spend</div>
                    <div>Installs</div>
                    <div>CPI</div>
                    <div>Reach</div>
                    <div>Impressions</div>
                  </div>

                  <div className="space-y-2">
                    {appGroup.items.map((it: any) => (
                      <div
                        key={`${appGroup.appNameID}-${it.country}`}
                        className="grid grid-cols-7 items-center gap-2 rounded px-2 pt-2 text-sm mb-0"
                      >
                        <div>
                          <Button size={"sm"} onClick={() => handleViewGame(appGroup.appNameID, it.country_code)} variant="outline" className="text-primary">
                            <div className="flex items-center gap-1">
                              <span>{getUnicodeFlagIcon(it.country_code.toUpperCase())}</span>
                              <span>{it.country}</span>
                            </div></Button>
                        </div>
                        <div className="font-medium"><Button onClick={() => handleViewGame(appGroup.appNameID, appGroup.country_code)} variant="ghost" className="text-primary">{it.total_active} / {it.total}</Button></div>
                        <div>{formatCurrency(it.total_spend)}</div>
                        <div>{formatNumberWithThousandSeparator(it.total_installs)}</div>
                        <div>{it.total_installs > 0 && formatCurrency(it.total_spend / it.total_installs)}</div>
                        <div>{formatNumberWithThousandSeparator(it.total_reach)}</div>
                        <div>{formatNumberWithThousandSeparator(it.total_impressions)}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {/* {index < (overviewData.length - 1) && <Separator />} */}

              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
};
