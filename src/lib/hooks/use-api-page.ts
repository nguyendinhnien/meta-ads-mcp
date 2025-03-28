import { formatPage } from "@/lib/utils";
import { useState } from "react";

import { getListPagesByIdApi, createPageApi, updatePageApi, deletePageApi } from "@/lib/api";

export const useApiPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createPage = async (page: any) => {
    setIsLoading(true);
    const formatted = {
      name: page.name,
      page_id: page.pageId,
      instagram_user_id: page.instagramUserId,
      url: page.url,
      workspace_code: page.workspaceCode,
    };
    try {
      const response = await createPageApi({ page: formatted });
      if (response.result != "success") {
        if (response.error) {
          return {
            error: response.error.description,
          };
        }
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to create page");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updatePage = async (page: any) => {
    setIsLoading(true);
    const formatted = {
      page_code: page.pageCode,
      name: page.name,
      page_id: page.pageId,
      instagram_user_id: page.instagramUserId,
      url: page.url,
      workspace_code: page.workspaceCode,
    };
    try {
      const response = await updatePageApi({ page: formatted });
      if (response.result != "success") {
        if (response.error) {
          return {
            error: response.error.description,
          };
        }
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to create page");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const deletePage = async (page: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: page.workspaceCode,
      page_code: page.pageCode,
    };
    try {
      const response = await deletePageApi({ page: formatted });
      if (response.result != "success") {
        if (response.error) {
          return {
            error: response.error.description,
          };
        }
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to create page");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListPages = async ({
    workspaceCode,
    page,
    search,
    from,
    to,
    limit,
  }: {
    workspaceCode: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListPagesByIdApi({
        workspaceCode,
        page,
        search,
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
        pages: response.data.records.map(formatPage),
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
    getListPages,
    createPage,
    updatePage,
    deletePage,
  };
};
