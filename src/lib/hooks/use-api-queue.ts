// use-open-ai.ts
// import {convertCampaignToFacebookPayload} from "@/lib/utils";

import {
  getListQueueByIdApi,
  runFacebookQueueApi,
  getStatsFacebookQueueByIdApi,
  doCreateQueueFacebookApi,
  doCreateQueueBulkFacebookApi,
} from "@/lib/api";
import { formatQueue } from "@/lib/utils";
import { useState } from "react";
import { toast } from "sonner";

export const useApiQueue = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListQueue = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    from,
    to,
    status,
    group,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    status?: string;
    group: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListQueueByIdApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        from,
        to,
        status,
        group,
      });
      if (response.result != "success") {
        toast.error(response.error.description);
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        queue: response.data.records.map(formatQueue),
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
  const getStatsFacebookQueue = async ({ workspaceCode }: { workspaceCode: string }) => {
    try {
      const response = await getStatsFacebookQueueByIdApi({ workspaceCode });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        stats: response.stats,
      };
    } catch (error) {
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
    }
  };

  const runFacebookQueue = async () => {
    setIsLoading(true);

    try {
      const response = await runFacebookQueueApi();
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
        stats: response.stats,
        action: response.action,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to run queue");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const doCreateQueueFacebook = async ({
    workspaceCode,
    adAccountId,
    originalAdAccountId,
    fbCampaign,
    cloneCampaigns,
  }: {
    workspaceCode: string;
    adAccountId: any;
    originalAdAccountId: any;
    fbCampaign: any;
    cloneCampaigns: any;
  }) => {
    setIsLoading(true);

    // Clone Image

    // Reformat campaign
    /* const campaignsFormatted = cloneCampaigns.map((campaign: any) => {
        const newCampaign = convertCampaignToFacebookPayload(campaign);
        return newCampaign;
      }); */

    try {
      const response = await doCreateQueueFacebookApi({
        workspaceCode,
        adAccountId,
        originalAdAccountId,
        fbCampaign,
        campaigns: cloneCampaigns,
      });
      if (response.result != "success") {
        throw new Error(response.error?.description);
      }
      return {
        result: response.result,
        stats: response.stats,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error instanceof Error ? error.message : String(error));
      toast.error(
        "Failed to create queue: " + (error instanceof Error ? error.message : String(error)),
      );
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const doCreateQueueBulkFacebook = async ({
    workspaceCode,
    adAccountId,
    type,
    action,
    payload,
  }: {
    workspaceCode: string;
    adAccountId: any;
    type: string;
    action: string;
    payload: any;
  }) => {
    setIsLoading(true);

    try {
      const response = await doCreateQueueBulkFacebookApi({
        workspaceCode,
        adAccountId,
        type,
        action,
        payload,
      });
      if (response.result != "success") {
        throw new Error(response.error?.description);
      }
      return {
        result: response.result,
        stats: response.stats,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error instanceof Error ? error.message : String(error));
      toast.error(
        "Failed to create queue: " + (error instanceof Error ? error.message : String(error)),
      );
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListQueue,
    runFacebookQueue,
    doCreateQueueFacebook,
    doCreateQueueBulkFacebook,
    getStatsFacebookQueue,
  };
};
