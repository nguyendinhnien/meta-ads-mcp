// use-open-ai.ts
import { useState } from "react";
import { GoogleCampaignData } from "@/lib/types-gg";

import {
  getListGGCampaignsApi,
  createGGCampaignApi,
  updateGGCampaignApi,
  updateGGConstantsApi,
  validateGGCampaignNameApi,
} from "@/lib/api-gg";
import {
  formatGGCampaign,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";

export const useApiGGCampaign = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const { keys, setKeys } = useKeys();

  const getListGGCampaigns = async ({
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
    status,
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
    status?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGCampaignsApi({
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
        status,
      });
      // if (response.result != "success") {
      //   throw new Error(response.errorMessage);
      // }
      return {
        currentPage: response.meta.current_page,
        totalPages: response.meta.last_page,
        pageLimit: response.meta.per_page,
        totalRecords: response.meta.total,
        campaigns: response.data.map(formatGGCampaign),
        ids: response.data.map((c: any) => {
          return c.campaign_id;
        }),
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

  const updateGGCampaign = async(workspaceCode: string, data: { [key: string]: GoogleCampaignData[] | any[] }) => {

    setIsLoading(true);
    try {
      const response = await updateGGCampaignApi(workspaceCode, data);
      if (response.result != "success") {
        console.log(response);
        throw new Error(response.errorMessage);
      }
      return true;
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };


  const createGGCampaign = async (workspaceCode: string, data: { [key: string]: GoogleCampaignData[] }) => {
    setIsLoading(true);
    try {
      const response = await createGGCampaignApi(workspaceCode, data);
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  const updateGGConstants = async () => {
    setIsLoading(true);
    try {
      const response = await updateGGConstantsApi();
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return response.data;
    } catch (error) {
      setIsError(true);
      console.error("Error fetching constants:", error);
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  const validateGGCampaignName = async ({
    workspaceCode,
    adAccountId,
    campaignName,
  }: {
    workspaceCode: string;
    adAccountId: string;
    campaignName: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await validateGGCampaignNameApi({ workspaceCode, adAccountId, campaignName });
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error fetching campaign name:", error);
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListGGCampaigns,
    createGGCampaign,
    updateGGCampaign,
    updateGGConstants,
    validateGGCampaignName,
  };
};
