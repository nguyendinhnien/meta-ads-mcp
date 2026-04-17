"use client";
import { useEffect, useState, Suspense } from "react";

import { GatherLoading } from "@/components/layout/pages/campaign-manage/gather-loading";
import { Header } from "@/components/layout/pages/campaign-manage/header";
import { Clone } from "@/components/layout/pages/campaign-manage/clone";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignConfig } from "@/lib/types";
import { collectLog } from "@/lib/utils";

export const CampaignManageSection = () => {
  return (
    <Suspense>
      <BoardComponent />
    </Suspense>
  );
};

function BoardComponent() {
  const {
    isLoading,
    getCampaign,
    getFbCampaign,
    getFbListAdsets,
    getFbListAds,
    getFbAudiences,
    getFbSavedAudiences,
  } = useApiCampaign();
  const { keys } = useKeys();
  const params = useSearchParams();

  /*  const [params, setParams] = useState(new URLSearchParams(searchParams));
   // Sync state with URL on external changes (e.g., browser back button)
    useEffect(() => {
      setParams(new URLSearchParams(searchParams));
   }, [searchParams]); */

  const campaignCode = params.get("campaignCode") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  type ActionType = "copy" | "create" | "edit";
  const action: ActionType = (params.get("action") as ActionType) ?? "copy";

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

  const [isFinished, setIsFinished] = useState(false);
  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);
  const [gatherError, setGatherError] = useState(false);
  const [gatherValue, setGatherValue] = useState(0);

  const [fbCampaign, setFbCampaign] = useState<Record<string, any>>({});
  const [fbAdsets, setFbAdsets] = useState<Record<string, any>>([]);
  const [fbAds, setFbAds] = useState<Record<string, any>>([]);
  const [fbAudiences, setFbAudiences] = useState<any[]>([]);
  const [fbSavedAudiences, setFbSavedAudiences] = useState<any[]>([]);

  useEffect(() => {
    if (!workspaceCode || !campaignCode || !userInfo) return;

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

      setGatherValue(20);

      // Gather Data Facebook
      const adAccountId = campaign?.adAccount.adAccountId;
      // change state address bar
      const url = new URL(window.location.href);
      url.searchParams.set("adAccountId", adAccountId);
      window.history.pushState({}, "", url.toString());

      const campaignId = campaign?.campaignPlatformId;
      // Get campaign
      const fbCampaignResponse = await getFbCampaign({
        workspaceCode,
        adAccountId,
        campaignId,
      });
      if (fbCampaignResponse?.result !== "success") {
        setGatherError(true);
        return;
      }

      const fbCampaignData = fbCampaignResponse?.campaign ?? null;
      setFbCampaign(fbCampaignData);

      setGatherValue(40);

      // Get adsets
      const fbAdsetsResponse = await getFbListAdsets({
        workspaceCode,
        adAccountId,
        campaignId,
      });
      if (fbAdsetsResponse?.result !== "success") {
        setGatherError(true);
        return;
      }
      const fbAdsetsData = fbAdsetsResponse?.adsets ?? null;
      setFbAdsets(fbAdsetsData);

      setGatherValue(60);

      // Update optimization_goal in fbCampaign
      const optimizationGoalLists = Array.isArray(fbAdsetsData)
        ? fbAdsetsData.map((adset: Record<string, any>) => adset.optimization_goal)
        : [];
      // get unique values
      const uniqueOptimizationGoals = Array.from(new Set(optimizationGoalLists));
      if (uniqueOptimizationGoals.length === 1) {
        setFbCampaign((prev) => ({
          ...prev,
          optimization_goal: uniqueOptimizationGoals[0],
        }));
      } else {
        setFbCampaign((prev) => ({
          ...prev,
          optimization_goal: "",
        }));
      }

      // Get ads
      const fbAdsResponse = await getFbListAds({
        workspaceCode,
        adAccountId,
        campaignId,
        getAsset: false,
      });
      if (fbAdsResponse?.result !== "success") {
        setGatherError(true);
        return;
      }
      const fbAdsData = fbAdsResponse?.ads ?? null;
      setFbAds(fbAdsData);

      setGatherValue(80);

      // Get audiences
      const getCustomAudiences = false;
      if (getCustomAudiences) {
        const fbAudiencesResponse = await getFbAudiences({
          workspaceCode,
          adAccountId,
        });
        if (fbAudiencesResponse?.result !== "success") {
          setGatherError(true);
          return;
        }
        const fbAudiencesData = fbAudiencesResponse?.custom_audiences ?? null;
        setFbAudiences(fbAudiencesData);
      }
      setGatherValue(90);

      // Get saved audiences
      const fbSavedAudiencesResponse = await getFbSavedAudiences({
        workspaceCode,
        adAccountId,
      });
      if (fbSavedAudiencesResponse?.result !== "success") {
        setGatherError(true);
        return;
      }
      const fbSavedAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? null;
      setFbSavedAudiences(fbSavedAudiencesData);

      setGatherValue(95);

      setTimeout(() => {
        setGatherValue(101);
        setIsFinished(true);
      }, 1000);

      // Stats
      interface AdSet {
        daily_budget: string;
      }

      const adsetsArray: AdSet[] = Array.isArray(fbAdsetsData) ? fbAdsetsData : [];
      const total_daily_budget: number = adsetsArray.reduce(
        (acc: number, adset: AdSet): number => {
          return acc + parseInt(adset.daily_budget);
        },
        0,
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

  useEffect(() => {
    if (action == "create") {
      setGatherValue(101);
      setIsFinished(true);
      setCampaign({ campaignName: "Default Name", adAccountId } as CampaignConfig);
      const currentDate = new Date();
      // create currentDate with format yyyy-mm-dd
      const formattedDate = currentDate.toISOString().split("T")[0];

      setFbCampaign({ name: `A|116||AND|IN|0|xxx|${formattedDate}||BR||Default Name` });

      const fetchCampaignAndGatherData = async () => {
        // Get saved audiences
        const fbSavedAudiencesResponse = await getFbSavedAudiences({
          workspaceCode,
          adAccountId,
        });
        if (fbSavedAudiencesResponse?.result !== "success") {
          setGatherError(true);
          return;
        }
        const fbSavedAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? null;
        setFbSavedAudiences(fbSavedAudiencesData);
      };
      fetchCampaignAndGatherData();
    }
  }, [action]);

  const handleChangeAccount = async (newAdAccountId: string) => {
    // Get audiences
    /* const fbAudiencesResponse = await getFbAudiences({
      workspaceCode,
      adAccountId: newAdAccountId,
    });
    if (fbAudiencesResponse?.result !== "success") {
      setGatherError(true);
      return;
    }
    const fbAudiencesData = fbAudiencesResponse?.custom_audiences ?? null;
    setFbAudiences(fbAudiencesData); */
    const fbSavedAudiencesResponse = await getFbSavedAudiences({
      workspaceCode,
      adAccountId: newAdAccountId,
    });
    if (fbSavedAudiencesResponse?.result !== "success") {
      setGatherError(true);
      return;
    }
    const fbAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? null;
    setFbAudiences(fbAudiencesData);
  };

  if (!inited || !userInfo) return;


  return (
    <>
      <>
        <Header userInfo={userInfo} campaign={campaign} />

        {gatherError && (
          <div className="mt-10 text-center">
            <h1 className="text-2xl font-bold text-red-500">Gather data got error</h1>
            <p className="mt-2 text-gray-500">Please try again later</p>
          </div>
        )}
        {action != "create" && <GatherLoading val={gatherValue} />}
        {campaign && fbCampaign && isFinished && gatherValue > 100 && (
          <Clone
            userInfo={userInfo}
            campaign={campaign}
            campaignCode={campaignCode}
            workspaceCode={workspaceCode}
            fbCampaign={fbCampaign}
            fbAdsets={fbAdsets}
            fbAds={fbAds}
            fbAudiences={fbAudiences}
            fbSavedAudiences={fbSavedAudiences}
            handleChangeAccount={handleChangeAccount}
            isLoading={isLoading}
            action={action}
          />
        )}
      </>
    </>
  );
}
