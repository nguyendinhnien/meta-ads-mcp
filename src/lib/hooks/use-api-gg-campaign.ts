// use-open-ai.ts
import { useState } from "react";
import { GoogleAdGroupData, CampaignGeneralData, GoogleCampaignData } from "@/lib/types-gg";

import {
  getListGGCampaignsApi,
  createGGCampaignApi,
  updateGGCampaignApi,
  getListGGImageAssetsApi,
  updateGGConstantsApi,
  getListGGAdGroupsApi,
  getListGGAdAssetsApi,
} from "@/lib/api-gg";
import {
  formatGGCampaign,
  formatGGAdGroup,
  formatGGAdAsset,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";

export const useApiGGCampaign = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const { keys, setKeys } = useKeys();

  const getListGGImageAssets = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    limit,
    inIds,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
    inIds?: string[];
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGImageAssetsApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        limit,
        inIds,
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

  const updateGGCampaign = async(data: { [key: string]: GoogleCampaignData[] | any[] }) => {
  // const updateGGCampaign = async ({
  //   resourceName,
  //   generalInfo,
  //   adGroups,
  // }: {
  //   resourceName: string;
  //   generalInfo: CampaignGeneralData;
  //   adGroups: GoogleAdGroupData[];
  // }) => {
    setIsLoading(true);
    try {
      const response = await updateGGCampaignApi(data);
      // const { fullCampaignName, packageName, dailyBudget, targetCPA, status, locations, languages } = generalInfo;
      // const response = await updateGGCampaignApi({
      //   resourceName,
      //   fullCampaignName,
      //   packageName,
      //   dailyBudget,
      //   targetCPA,
      //   status,
      //   locations,
      //   languages,
      //   adGroups,
      // });
      if (response.result != "success") {
        console.log(response);
        throw new Error(response.errorMessage);
      }
      return true;
      // return {
      //   currentPage: 1, // response.data.current_page,
      //   totalPages: 1, //response.data.total_pages,
      //   pageLimit: 1, //response.data.page_limit,
      //   totalRecords: response.data.length, // response.data.total_records,
      //   campaigns: response.data.map(formatGGCampaign),
      //   ids: response.data.map((c: any) => {
      //     return c.campaign_id;
      //   }),
      // };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };


  const createGGCampaign = async (data: { [key: string]: GoogleCampaignData[] }) => {
    setIsLoading(true);
    try {
      const response = await createGGCampaignApi(data);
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

  const getListGGAdGroups = async ({
    workspaceCode,
    adAccountId,
    campaignId,
    page,
    limit,
  }: {
    workspaceCode: string;
    adAccountId: string;
    campaignId: string;
    page?: number;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGAdGroupsApi({
        workspaceCode,
        adAccountId,
        campaignId,
        page,
        limit,
      });
      
      return {
        currentPage: response.meta.current_page,
        totalPages: response.meta.last_page,
        pageLimit: response.meta.per_page,
        totalRecords: response.meta.total,
        adGroups: response.data.map(formatGGAdGroup),
        ids: response.data.map((c: any) => {
          return c.ad_group_id;
        }),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching ad groups:", error);
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  const getListGGAdAssets = async ({
    workspaceCode,
    adAccountId,
    campaignId,
    adGroupId,
    page,
    limit,
  }: {
    workspaceCode: string;
    adAccountId: string;
    campaignId: string;
    adGroupId: string;
    page?: number;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGAdAssetsApi({
        workspaceCode,
        adAccountId,
        campaignId,
        adGroupId,
        page,
        limit,
      });
      return {
        currentPage: response.meta.current_page,
        totalPages: response.meta.last_page,
        pageLimit: response.meta.per_page,
        totalRecords: response.meta.total,
        adAssets: response.data.map(formatGGAdAsset),
        ids: response.data.map((c: any) => {
          return c.ad_id;
        }),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching ad groups:", error);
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
    getListGGImageAssets,
    updateGGConstants,
    getListGGAdGroups,
    getListGGAdAssets,
  };
};
