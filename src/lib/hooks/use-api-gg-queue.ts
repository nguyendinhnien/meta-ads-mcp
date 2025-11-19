import { useState } from "react";
import { getListGGQueueApi, viewGGQueueApi, retryGGQueueApi } from "@/lib/api-gg";
import { formatGGQueue } from "@/lib/utils";
import { toast } from "sonner";

export const useApiGGQueue = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const viewGGQueue = async ({
    workspaceCode,
    adAccountId,
    jobId,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    jobId: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await viewGGQueueApi({
        workspaceCode,
        adAccountId,
        jobId,
      });
      return response.data[0];
    } catch (error) {
      setIsError(true);
      console.error("Error fetching GG queue:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const getListGGQueue = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    from,
    to,
    status,
    limit,
    action,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    status?: string;
    limit?: number;
    action?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGQueueApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        from,
        to,
        status,
        limit,
        action,
      });
      
      return {
        currentPage: response.meta.current_page,
        totalPages: response.meta.last_page,
        pageLimit: response.meta.per_page,
        totalRecords: response.meta.total,
        jobs: response.data.map(formatGGQueue),
        ids: response.data.map((c: any) => {
          return c.resource_name;
        }),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching GG queue:", error);
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  const retryGGQueue = async ({
    workspaceCode,
    adAccountId,
    jobId,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    jobId: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await retryGGQueueApi({
        workspaceCode,
        adAccountId,
        jobId,
      });
      toast.success("Job has been queued for retry");
      return response.data;
    } catch (error) {
      setIsError(true);
      toast.error("Failed to retry job");
      console.error("Error retrying GG queue job:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListGGQueue,
    viewGGQueue,
    retryGGQueue,
  };
}; 