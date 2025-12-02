import { formatActivity } from "@/lib/utils";
import { useState } from "react";

import { getListActivitiesByIdApi } from "@/lib/api";

export const useApiActivity = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListActivities = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    member,
    appId,
    from,
    to,
    limit,
    gameId,
    type,
    idQueueGroup,
    orderBy,
    orderType,
    showType,
  }: {
    workspaceCode: string;
    adAccountId: string;
    page?: number;
    appId?: string;
    search?: string;
    member?: string;
    from?: string;
    to?: string;
    limit?: number;
    gameId?: string;
    type?: string;
    idQueueGroup?: number;
    showType?: string;
    orderBy: string;
    orderType: string;
  }) => {
    setIsLoading(true);
    setIsError(false);
    try {
      const response = await getListActivitiesByIdApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        member,
        appId,
        from,
        to,
        limit,
        gameId,
        type,
        idQueueGroup,
        orderBy,
        orderType,
        showType,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        activities: response.data.records.map(formatActivity),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch activities",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListActivities,
  };
};
