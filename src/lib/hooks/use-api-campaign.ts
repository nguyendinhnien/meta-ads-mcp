// use-open-ai.ts
import { useState } from "react";

import {
  getListCampaignsApi,
  getListAdsetsApi,
  getListAdsApi,
  getOverviewCampaignsApi,
  getCampaignByCampaignIdApi,
  getFbCampaignApi,
  getFbListAdsetsApi,
  getFbListAdsApi,
  getFbAudiencesApi,
  getFbSavedAudiencesApi,
  doSyncCampaignApi,
  getGeneralDataApi,
  getCheckAppPageApi,
  getFbCampaignCreatorApi,
  getCampaignEvaluationApi,
} from "@/lib/api";
import {
  formatApp,
  formatCampaign,
  formatAdsetCreator,
  formatCountry,
  formatGame,
  formatLimit,
  formatPage,
  formatAdsetObj,
  formatAdCreator,
  formatAdObj,
  formatAsset,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { toast } from "sonner";

export const useApiCampaign = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isLoading2, setIsLoading2] = useState(false);
  const [isError, setIsError] = useState(false);
  const { keys, setKeys } = useKeys();

  const getListCampaigns = async ({
    workspaceCode,
    adAccountId,
    country,
    gameId,
    page,
    search,
    from,
    to,
    limit,
    ids,
    budgetStrategy,
    platform,
    countries,
    games,
    status,
    include_ids,
  }: {
    workspaceCode: string;
    adAccountId: string;
    country?: string;
    gameId?: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
    ids?: string[];
    budgetStrategy?: string;
    platform?: string;
    countries?: string[];
    games?: string[];
    status?: string;
    include_ids?: string[];
  }) => {
    setIsLoading(true);
    try {
      const response = await getListCampaignsApi({
        workspaceCode,
        adAccountId,
        gameId,
        country,
        page,
        search,
        from,
        to,
        limit,
        ids,
        budgetStrategy,
        platform,
        countries,
        games,
        status,
        include_ids,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        totalRecords: response.data.total_records,
        campaigns: response.data.records.map(formatCampaign),
        ids: response.data.ids,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch campaigns",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getListAdsets = async ({
    workspaceCode,
    adAccountId,
    country,
    gameId,
    page,
    search,
    search_campaign,
    from,
    to,
    limit,
    ids,
    budgetStrategy,
    platform,
    countries,
    games,
    status,
    include_ids,
    getDaysInsight,
  }: {
    workspaceCode: string;
    adAccountId: string;
    country?: string;
    gameId?: string;
    page?: number;
    search?: string;
    search_campaign?: string;
    from?: string;
    to?: string;
    limit?: number;
    ids?: string[];
    budgetStrategy?: string;
    platform?: string;
    countries?: string[];
    games?: string[];
    include_ids?: string[];
    status?: string;
    getDaysInsight?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListAdsetsApi({
        workspaceCode,
        adAccountId,
        gameId,
        country,
        page,
        search,
        search_campaign,
        from,
        to,
        limit,
        ids,
        budgetStrategy,
        platform,
        countries,
        games,
        status,
        include_ids,
        getDaysInsight,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        totalRecords: response.data.total_records,
        // campaigns: response.data.records.map(formatCampaign),
        adsets: response.data.records.map(formatAdsetCreator),
        // ids: response.data.ids,
        objIds: response.data.obj_ids.map(formatAdsetObj),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch campaigns",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getListAds = async ({
    workspaceCode,
    adAccountId,
    country,
    gameId,
    page,
    search,
    search_campaign,
    from,
    to,
    limit,
    ids,
    platform,
    countries,
    games,
    status,
    include_ids,
    getDaysInsight,
  }: {
    workspaceCode: string;
    adAccountId: string;
    country?: string;
    gameId?: string;
    page?: number;
    search?: string;
    search_campaign?: string;
    from?: string;
    to?: string;
    limit?: number;
    ids?: string[];
    platform?: string;
    countries?: string[];
    games?: string[];
    include_ids?: string[];
    status?: string;
    getDaysInsight?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListAdsApi({
        workspaceCode,
        adAccountId,
        gameId,
        country,
        page,
        search,
        search_campaign,
        from,
        to,
        limit,
        ids,
        platform,
        countries,
        games,
        status,
        include_ids,
        getDaysInsight,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        totalRecords: response.data.total_records,
        // campaigns: response.data.records.map(formatCampaign),
        ads: response.data.records.map(formatAdCreator),
        // ids: response.data.ids,
        objIds: response.data.obj_ids.map(formatAdObj),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch campaigns",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  const getOverviewCampaigns = async ({
    workspaceCode,
    adAccountId,
    country,
    gameId,
    // page,
    search,
    from,
    to,
    // limit,
    // ids,
    // budgetStrategy,
    platform,
  }: {
    workspaceCode: string;
    adAccountId: string;
    country?: string;
    gameId?: string;
    // page?: number;
    search?: string;
    from?: string;
    to?: string;
    // limit?: number;
    // ids?: string[];
    // budgetStrategy?: string;
    platform?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getOverviewCampaignsApi({
        workspaceCode,
        adAccountId,
        gameId,
        country,
        // page,
        search,
        from,
        to,
        // limit,
        // ids,
        // budgetStrategy,
        platform,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        records: response.data.records,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch overview campaigns",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  const getCampaign = async ({ campaignCode, fields }: { campaignCode: string; fields?: any }) => {
    setIsLoading(true);
    try {
      const response = await getCampaignByCampaignIdApi({ campaignCode, fields });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        campaign: formatCampaign(response.data),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getCampaignAiAnalysis = async ({ id, fields }: { id: string; fields?: any }) => {
    setIsLoading2(true);
    try {
      const response = await getCampaignEvaluationApi({ id, fields });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        evaluation: response.evaluation,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading2(false);
    }
  };
  const getFbCampaign = async ({
    workspaceCode,
    adAccountId,
    campaignId,
  }: {
    workspaceCode: string;
    adAccountId: string;
    campaignId: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getFbCampaignApi({ workspaceCode, adAccountId, campaignId });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        result: response.result,
        campaign: response.campaign,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getFbCampaignCreator = async ({
    workspaceCode,
    adAccountId,
    campaignId,
    adsetId,
  }: {
    workspaceCode: string;
    adAccountId: string;
    campaignId: string;
    adsetId?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getFbCampaignCreatorApi({
        workspaceCode,
        adAccountId,
        campaignId,
        adsetId,
      });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        result: response.result,
        campaign: formatCampaign(response.campaign),
        adset: formatAdsetCreator(response.adset),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getFbListAdsets = async ({
    workspaceCode,
    adAccountId,
    campaignId,
  }: {
    workspaceCode: string;
    adAccountId: string;
    campaignId: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getFbListAdsetsApi({ workspaceCode, adAccountId, campaignId });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        result: response.result,
        adsets: response.adsets,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getFbListAds = async ({
    workspaceCode,
    adAccountId,
    getAsset = false,
    campaignId,
    adId,
    getAsset,
  }: {
    workspaceCode: string;
    adAccountId: string;
    getAsset?: boolean;
    campaignId?: string;
    adId?: string;
    getAsset?: boolean;
  }) => {
    if (!campaignId && !adId) {
      toast.error("Please provide campaignId or adId");
      return {};
    }
    setIsLoading(true);

    try {
      const response = await getFbListAdsApi({
        workspaceCode,
        adAccountId,
        campaignId,
        adId,
        getAsset,
      });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      if (response?.errors?.video_errors && response.errors.video_errors.length > 0) {
        response.errors.video_errors.forEach((err: any) => {
          toast.error("Video ad_id: " + err?.ad_id + " " + JSON.stringify(err.message || err), {
            duration: 10000,
          });
        });
      }
      if (response?.errors?.image_errors && response.errors.image_errors.length > 0) {
        response.errors.image_errors.forEach((err: any) => {
          toast.error("Image ad_id: " + err?.ad_id + " " + JSON.stringify(err.message || err), {
            duration: 10000,
          });
        });
      }
      return {
        result: response.result,
        ads: response.ads,
        assets: response.assets.map(formatAsset),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getFbAudiences = async ({
    workspaceCode,
    adAccountId,
  }: {
    workspaceCode: string;
    adAccountId: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getFbAudiencesApi({ workspaceCode, adAccountId });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        result: response.result,
        custom_audiences: response.custom_audiences,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  const getFbSavedAudiences = async ({
    workspaceCode,
    adAccountId,
  }: {
    workspaceCode: string;
    adAccountId: string;
  }) => {
    setIsLoading(true);
    try {
      // Update cache data
      const res = await getGeneralDataApi();
      setKeys((prevKeys) => ({
        ...prevKeys,
        apps: res.apps.map(formatApp) || undefined,
        pages: res.pages.map(formatPage) || undefined,
        countries: res.countries.map(formatCountry) || undefined,
        games: res.games.map(formatGame) || undefined,
        limits: res.limits.map(formatLimit) || undefined,
      }));

      const response = await getFbSavedAudiencesApi({ workspaceCode, adAccountId });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        result: response.result,
        saved_audiences: response.saved_audiences,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  const doSyncCampaign = async ({
    workspaceCode,
    adAccountId,
  }: {
    workspaceCode: string;
    adAccountId: string;
  }) => {
    setIsLoading(true);
    try {
      toast.info("Please wait while syncing campaigns and adsets...");

      await getFbSavedAudiencesApi({ workspaceCode, adAccountId, force: 1 });

      const response = await doSyncCampaignApi({ workspaceCode, adAccountId });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      } else {
        toast.success("Sync campaign and adset successfully");
      }

      return {
        result: response.result,
        stats: response.stats,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  const getCheckAppPage = async ({
    workspaceCode,
    adAccountId,
    type,
    id,
  }: {
    workspaceCode: string;
    adAccountId: string;
    type: string;
    id: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getCheckAppPageApi({ workspaceCode, adAccountId, type, id });
      console.log("getCheckAppPageApi", response);
      if (response.result != "success") {
        let message = response?.error?.description || "Failed to check " + type;
        if (response?.data?.error?.error_user_msg) {
          message = response.data.error.error_user_msg || message;
        }

        return {
          result: "failed",
          data: {
            message: message,
          },
        };
      }
      return {
        result: response.result,
        data: response.data,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        result: "failed",
        data: {
          message: "Failed to check app or page",
        },
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isLoading2,
    isError,
    getListCampaigns,
    getListAdsets,
    getListAds,
    getOverviewCampaigns,
    getCampaign,
    getFbCampaign,
    getFbCampaignCreator,
    getFbListAdsets,
    getFbListAds,
    getFbAudiences,
    getFbSavedAudiences,
    doSyncCampaign,
    getCheckAppPage,
    getCampaignAiAnalysis,
  };
};
