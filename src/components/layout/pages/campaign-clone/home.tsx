"use client";
import { useEffect, useState, Suspense } from "react";

import { SkeletonLoading } from "@/components/layout/pages/campaign-clone/SkeletonLoading";
import { Header } from "@/components/layout/pages/campaign-clone/header";
import { Clone } from "@/components/layout/pages/campaign-clone/clone";
import { GatherLoading } from "@/components/layout/pages/campaign-clone/gather-loading";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";

import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignConfig } from "@/lib/types";
import {
  cn,
  collectLog,
  formatCurrency,
  formatNumberWithThousandSeparator,
} from "@/lib/utils";
import { set } from "date-fns";

export const CampaignCloneSection = () => {
  return (
    <Suspense>
      <BoardComponent />
    </Suspense>
  );
};

function BoardComponent() {
  const {
    isLoading,
    isError,
    getCampaign,
    getFbCampaign,
    getFbListAdsets,
    getFbListAds,
    getFbAudiences,
  } = useApiCampaign();
  const { keys } = useKeys();
  const searchParams = useSearchParams();

  const params = new URLSearchParams(searchParams.toString());

  const campaignCode = params.get("campaignCode") ?? "";

  /* const options = useMemo(() => {
    return {
      tab, channel: Number(channel), id,offer_id,provider,deep_link,notification
    };
  }, []); */

  /* useEffect(() => {

  }, []);
  */

  const userInfo = keys.userInfo;
  const [campaign, setCampaign] = useState<CampaignConfig | null>(null);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);
  const [gatherError, setGatherError] = useState(false);
  const [gatherValue, setGatherValue] = useState(0);

  const [fbCampaign, setFbCampaign] = useState<Record<string, any>>({});
  const [fbAdsets, setFbAdsets] = useState<Record<string, any>>({});
  const [fbAds, setFbAds] = useState<Record<string, any>>({});
  const [fbAudiences, setFbAudiences] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!campaignCode || !userInfo) return;
    const fetchCampaignAndGatherData = async () => {

      const campaignData = await getCampaign({
        campaignCode,
      });
      const campaign = campaignData?.campaign ?? null;
      if (!campaign) {
        setGatherError(true);
        return;
      }
      setCampaign(campaign);

      setGatherValue((val) => val + 25);

      // Gather Data Facebook
      const adAccountId = campaign?.adAccount.adAccountId;
      const campaignId = campaign?.campaignPlatformId;
      // Get campaign
      const fbCampaignResponse = await getFbCampaign({
        adAccountId,
        campaignId,
      });
      if (fbCampaignResponse?.result !== "success") {
        setGatherError(true);
        return;
      }

      const fbCampaignData = fbCampaignResponse?.campaign ?? null;
      setFbCampaign(fbCampaignData);

      setGatherValue((val) => val + 25);

      // Get adsets
      const fbAdsetsResponse = await getFbListAdsets({
        adAccountId,
        campaignId,
      });
      if (fbAdsetsResponse?.result !== "success") {
        setGatherError(true);
        return;
      }
      const fbAdsetsData = fbAdsetsResponse?.adsets ?? null;
      setFbAdsets(fbAdsetsData);

      setGatherValue((val) => val + 25);

      // Get ads
      const fbAdsResponse = await getFbListAds({
        adAccountId,
        campaignId,
      });
      if (fbAdsResponse?.result !== "success") {
        setGatherError(true);
        return;
      }
      const fbAdsData = fbAdsResponse?.ads ?? null;
      setFbAds(fbAdsData);
      setGatherValue((val) => val + 25);


      // Get audiences
      const fbAudiencesResponse = await getFbAudiences({
        adAccountId,
      });
      if (fbAudiencesResponse?.result !== "success") {
        setGatherError(true);
        return;
      }
      const fbAudiencesData = fbAudiencesResponse?.custom_audiences ?? null;
      setFbAudiences(fbAudiencesData);


      setTimeout(() => {
        setGatherValue(101);
      }, 1000);


      // Stats
      interface AdSet {
        daily_budget: string;
      }

      const total_daily_budget: number = (fbAdsetsData as AdSet[]).reduce(
        (acc: number, adset: AdSet): number => {
          return acc + parseInt(adset.daily_budget) / 100;
        },
        0
      );
      setFbCampaign((prev) => ({
        ...prev,
        stats: { ...prev.stats, total_daily_budget },
      }));
    };
    fetchCampaignAndGatherData();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "CLONE_CAMPAIGN_VIEW",
      adAccountId: campaign?.adAccount.adAccountId,
    });
  }, [campaignCode]);

  const handleChangeAccount = async (newAdAccountId: string) => {
    // Get audiences
    const fbAudiencesResponse = await getFbAudiences({
      adAccountId: newAdAccountId,
    });
    if (fbAudiencesResponse?.result !== "success") {
      setGatherError(true);
      return;
    }
    const fbAudiencesData = fbAudiencesResponse?.custom_audiences ?? null;
    setFbAudiences(fbAudiencesData);
  };

  if (!inited || !userInfo) return;


  return (
    <>
      <>
        <Header userInfo={userInfo} campaign={campaign} />

        {gatherError && (
          <div className="text-center mt-10">
            <h1 className="text-2xl font-bold">Campaign not found</h1>
            <p className="text-gray-500 mt-2">Please try again</p>
          </div>
        )}
        <GatherLoading val={gatherValue} />
        {campaign && fbCampaign && gatherValue > 100 && (
          <Clone
            userInfo={userInfo}
            campaign={campaign}
            fbCampaign={fbCampaign}
            fbAdsets={fbAdsets}
            fbAds={fbAds}
            fbAudiences={fbAudiences}
            handleChangeAccount={handleChangeAccount}
            isLoading={isLoading}
          />
        )}
      </>
    </>
  );
}
