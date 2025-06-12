// use-open-ai.ts
import { useState } from "react";
import { AdGroupData, CampaignGeneralData } from "@/lib/types-gg";

import {
  getListGGCampaignsApi,
  createGGCampaignApi,
  updateGGCampaignApi,
  getListGGImageAssetsApi,
} from "@/lib/api-gg";
import {
  formatGGCampaign,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";

export const useApiGGCampaign = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const { keys, setKeys } = useKeys();

  const getListGGImageAssets = async () => {
    setIsLoading(true);
    try {
      const response = await getListGGImageAssetsApi();
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: 1, // response.data.current_page,
        totalPages: 1, //response.data.total_pages,
        pageLimit: 1, //response.data.page_limit,
        totalRecords: response.data.length, // response.data.total_records,
        campaigns: response.data.map(formatGGCampaign),
        ids: response.data.map((c: any) => {
          return c.resourceName;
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
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: 1, // response.data.current_page,
        totalPages: 1, //response.data.total_pages,
        pageLimit: 1, //response.data.page_limit,
        totalRecords: response.data.length, // response.data.total_records,
        campaigns: response.data.map(formatGGCampaign),
        ids: response.data.map((c: any) => {
          return c.resourceName;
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

  const updateGGCampaign = async ({
    resourceName,
    generalInfo,
    adGroups,
  }: {
    resourceName: string;
    generalInfo: CampaignGeneralData;
    adGroups: AdGroupData[];
  }) => {
    setIsLoading(true);
    try {
      const { fullCampaignName, packageName, dailyBudget, targetCPA, status, locations, languages } = generalInfo;
      const response = await updateGGCampaignApi({
        resourceName,
        fullCampaignName,
        packageName,
        dailyBudget,
        targetCPA,
        status,
        locations,
        languages,
        adGroups,
      });
      if (response.result != "success") {
        console.log(response);
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: 1, // response.data.current_page,
        totalPages: 1, //response.data.total_pages,
        pageLimit: 1, //response.data.page_limit,
        totalRecords: response.data.length, // response.data.total_records,
        campaigns: response.data.map(formatGGCampaign),
        ids: response.data.map((c: any) => {
          return c.resourceName;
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

  const createGGCampaign = async (generalInfo: CampaignGeneralData, listAdGroupsInfo: AdGroupData[]) => {
    setIsLoading(true);
    try {
      const response = await createGGCampaignApi(generalInfo, listAdGroupsInfo);
      if (response.result != "success") {
        console.log(response);
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: 1, // response.data.current_page,
        totalPages: 1, //response.data.total_pages,
        pageLimit: 1, //response.data.page_limit,
        totalRecords: response.data.length, // response.data.total_records,
        campaigns: response.data.map(formatGGCampaign),
        ids: response.data.map((c: any) => {
          return c.resourceName;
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

  return {
    isLoading,
    isError,
    getListGGCampaigns,
    createGGCampaign,
    updateGGCampaign,
    getListGGImageAssets,
  };
};
