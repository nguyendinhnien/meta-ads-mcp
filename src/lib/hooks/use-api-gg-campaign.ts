// use-open-ai.ts
import { useState } from "react";

import {
  getListGGCampaignsApi,
  createGGCampaignApi,
  updateGGCampaignApi,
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
    fullCampaignName,
    packageName,
    dailyBudget,
    targetCPA,
    status,
    locations,
    languages,
  }: {
    resourceName: string;
    fullCampaignName: string;
    packageName: string;
    dailyBudget: number;
    targetCPA: number;
    status: string;
    locations: { [key: string]: string[] };
    languages: { [key: string]: string[] };
  }) => {
    setIsLoading(true);
    try {
      const response = await updateGGCampaignApi({
        resourceName,
        fullCampaignName,
        packageName,
        dailyBudget,
        targetCPA,
        status,
        locations,
        languages,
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

  const createGGCampaign = async ({
    fullCampaignName,
    packageName,
    dailyBudget,
    targetCPA,
    // status,
    locations,
    languages,
  }: {
    fullCampaignName: string;
    packageName: string;
    dailyBudget: number;
    targetCPA: number;
    // status: string;
    locations: { [key: string]: string[] };
    languages: { [key: string]: string[] };
  }) => {
    setIsLoading(true);
    try {
      const response = await createGGCampaignApi({
        fullCampaignName,
        packageName,
        dailyBudget,
        targetCPA,
        // status,
        locations,
        languages,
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

  return {
    isLoading,
    isError,
    getListGGCampaigns,
    createGGCampaign,
    updateGGCampaign,
  };
};
