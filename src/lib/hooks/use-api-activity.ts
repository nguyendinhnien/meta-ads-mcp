import { formatActivity } from "@/lib/utils";
import { useState } from "react";

import { getListActivitiesByIdApi } from "@/lib/api";

export const useApiActivity = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListActivities = async ({
    workspaceCode,
    page,
    search,
    appId,
    from,
    to,
    limit,
  }: {
    workspaceCode: string;
    page?: number;
    appId?: string;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListActivitiesByIdApi({
        workspaceCode,
        page,
        search,
        appId,
        from,
        to,
        limit,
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
      return {};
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
