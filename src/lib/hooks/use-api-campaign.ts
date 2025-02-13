// use-open-ai.ts
import { useState } from "react";
import { toast } from "sonner";
import { useCookies } from "react-cookie";
import { useRouter } from "next/navigation";
import { CampaignConfig } from "@/lib/types";
import {convertCampaignToFacebookPayload} from "@/lib/utils";

import {
  getListCampaignsByIdApi, getCampaignByCampaignIdApi, getFbCampaignApi, getFbListAdsetsApi, getFbListAdsApi, getFbAudiencesApi,
  doSyncCampaignApi, doCreateQueueFacebookApi
} from "@/lib/api";
import { formatCampaign } from "@/lib/utils";

export const useApiCampaign = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListCampaigns = async ({adId, page, search, from, to}:{adId: string;page:number;search:string; from: string; to:string}) => {
    setIsLoading(true);
    try {
      const response = await getListCampaignsByIdApi({adId, page, search, from, to});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        campaigns: response.data.records
          .map(formatCampaign),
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

  const getCampaign = async ({campaignCode}:{campaignCode:string;}) => {
    setIsLoading(true);
    try {
      const response = await getCampaignByCampaignIdApi({campaignCode});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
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
  const getFbCampaign = async ({adAccountId, campaignId}:{adAccountId: string; campaignId:string}) => {
    setIsLoading(true);
    try {
      const response = await getFbCampaignApi({adAccountId, campaignId});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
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
  const getFbListAdsets = async ({adAccountId, campaignId}:{adAccountId: string; campaignId:string}) => {
    setIsLoading(true);
    try {
      const response = await getFbListAdsetsApi({adAccountId, campaignId});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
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
  const getFbListAds = async ({adAccountId, campaignId}:{adAccountId: string; campaignId:string}) => {
    setIsLoading(true);
    try {
      const response = await getFbListAdsApi({adAccountId, campaignId});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
        ads: response.ads,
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
  const getFbAudiences = async ({adAccountId}:{adAccountId: string;}) => {
    setIsLoading(true);
    try {
      const response = await getFbAudiencesApi({adAccountId});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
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
  const doSyncCampaign = async ({adId}:{adId: string}) => {
    setIsLoading(true);
    try {
      const response = await doSyncCampaignApi({adId});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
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
  const doCreateQueueFacebook = async ({adAccountId, fbCampaign, cloneCampaigns}:{adAccountId:any;fbCampaign: any; cloneCampaigns: any}) => {
    setIsLoading(true);

    // Clone Image

    // Reformat campaign
    const campaignsFormatted = cloneCampaigns.map((campaign: any) => {
      const newCampaign = convertCampaignToFacebookPayload(campaign);
      return newCampaign;
    });

    try {
      const response = await doCreateQueueFacebookApi({adAccountId, fbCampaign, campaigns: campaignsFormatted});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
        stats: response.stats,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to create queue");
      return {
        result: 'error',
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, isError, getListCampaigns, getCampaign, getFbCampaign, getFbListAdsets, getFbListAds, getFbAudiences, doSyncCampaign, doCreateQueueFacebook, };
};
