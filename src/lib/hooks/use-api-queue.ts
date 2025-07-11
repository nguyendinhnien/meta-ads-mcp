// use-open-ai.ts
// import {convertCampaignToFacebookPayload} from "@/lib/utils";

import {
  getListQueueByIdApi,
  getListQueueGroupApi,
  runFacebookQueueApi,
  getStatsFacebookQueueByIdApi,
  doCreateQueueFacebookApi,
  doCreateQueueFacebookLogApi,
  doCreateQueueBulkFacebookApi,
  doActionQueueGroupApi,
  doGroupQueueRetryFacebookApi,
  getQueueGroupApi,
} from "@/lib/api";
import { formatQueue, formatQueueGroup } from "@/lib/utils";
import { useState } from "react";
import { toast } from "sonner";

export const useApiQueue = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const getListQueue = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    from,
    to,
    status,
    group,
    id,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    status?: string;
    group?: number;
    id?: number;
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
        id,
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
      return {
        error: "Failed to fetch queues",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getListQueueGroup = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    from,
    to,
    status,
    country,
    gameId,
    member,
    action,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    status?: string;
    country?: string;
    gameId?: string;
    member?: string;
    action?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListQueueGroupApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        from,
        to,
        status,
        country,
        gameId,
        member,
        action,
      });
      if (response.result != "success") {
        toast.error(response.error.description);
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        totalCount: response.data.total_count,
        queueGroup: response.data.records.map(formatQueueGroup),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch queue groups",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const getQueueGroup = async ({ idQueueGroup }: { idQueueGroup: number }) => {
    setIsLoading(true);
    try {
      const response = await getQueueGroupApi({
        idQueueGroup,
      });
      if (response.result != "success") {
        toast.error(response.error.description);
        throw new Error(response.errorMessage);
      }
      return {
        queueGroup: formatQueueGroup(response.queue_group),
        dataConfig: response.data_config,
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
  const getQueueGroup = async ({ idQueueGroup }: { idQueueGroup: number }) => {
    setIsLoading(true);
    try {
      const response = await getQueueGroupApi({
        idQueueGroup,
      });
      if (response.result != "success") {
        toast.error(response.error.description);
        throw new Error(response.errorMessage);
      }
      return {
        queueGroup: formatQueueGroup(response.queue_group),
        dataConfig: response.data_config,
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
    logType,
    dataConfig,
  }: {
    workspaceCode: string;
    adAccountId: any;
    originalAdAccountId: any;
    fbCampaign: any;
    cloneCampaigns: any;
    logType: string;
    dataConfig?: any; // Optional, if you need to pass additional data
  }) => {
    setIsLoading(true);

    // Clone Image

    // Reformat campaign
    /* const campaignsFormatted = cloneCampaigns.map((campaign: any) => {
        const newCampaign = convertCampaignToFacebookPayload(campaign);
        return newCampaign;
      }); */

    try {
      // Create log before create queue
      await doCreateQueueFacebookLogApi({
        workspaceCode,
        adAccountId,
        originalAdAccountId,
        fbCampaign,
        campaigns: cloneCampaigns,
        logType,
        dataConfig,
      });

      const response = await doCreateQueueFacebookApi({
        workspaceCode,
        adAccountId,
        originalAdAccountId,
        fbCampaign,
        campaigns: cloneCampaigns,
        dataConfig,
        creationType: logType,
      });
      if (response.result != "success") {
        throw new Error(response.error?.description);
      }
      return {
        result: response.result,
        stats: response.stats,
        allowAutoApprove: response.final_approve_role == "auto",
        finalApproveRole: response.final_approve_role,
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
        allowAutoApprove: response.final_approve_role == "auto",
        finalApproveRole: response.final_approve_role,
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

  const doActionQueueGroup = async ({
    action,
    groupCode,
    workspaceCode,
    reason,
  }: {
    action: string;
    groupCode: string;
    workspaceCode: string;
    reason?: string;
  }) => {
    setIsSaving(true);

    try {
      const response = await doActionQueueGroupApi({ action, groupCode, workspaceCode, reason });
      if (response.result != "success") {
        return {
          result: "fail",
          error: { ...response.error },
        };
      }
      return {
        result: response.result,
        queueGroup: formatQueueGroup(response.queue_group),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to " + action + " queue group");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsSaving(false);
    }
  };

  const doGroupQueueRetryFacebook = async ({
    workspaceCode,
    idQueueGroup,
  }: {
    workspaceCode: string;
    idQueueGroup: number;
  }) => {
    setIsSaving(true);

    try {
      const response = await doGroupQueueRetryFacebookApi({ workspaceCode, idQueueGroup });
      if (response.result != "success") {
        return {
          result: "fail",
          error: { ...response.error },
        };
      }
      return {
        result: response.result,
        queueGroup: formatQueueGroup(response.queue_group),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to retry queue group");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isSaving,
    isLoading,
    isError,
    getListQueue,
    getListQueueGroup,
    doActionQueueGroup,
    runFacebookQueue,
    doCreateQueueFacebook,
    getQueueGroup,
    doCreateQueueBulkFacebook,
    doGroupQueueRetryFacebook,
    getStatsFacebookQueue,
  };
};
