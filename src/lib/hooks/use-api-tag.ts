// use-open-ai.ts
import { formatTag } from "@/lib/utils";
import { useState } from "react";

import { getListTagsByIdApi } from "@/lib/api";

export const useApiTag = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListTags = async ({ workspaceCode }: { workspaceCode: string }) => {
    setIsLoading(true);
    try {
      const response = await getListTagsByIdApi({
        workspaceCode,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        tags: response.data.records.map(formatTag),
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
    getListTags,
  };
};
