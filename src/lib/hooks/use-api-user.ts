// use-open-ai.ts
import { formatUser } from "@/lib/utils";
import { useState } from "react";

import { getUsersApi } from "@/lib/api";
import { toast } from "sonner";

export const useApiUser = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getUsers = async (params: any) => {
    setIsLoading(true);
    try {
      const response = await getUsersApi(params);
      if (response.result != "success") {
        if (response.error) {
          return {
            error: response.error.description,
          };
        }
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        users: response.data.records.map(formatUser),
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
    getUsers,
  };
};
