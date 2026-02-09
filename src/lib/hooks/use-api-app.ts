import { formatApp } from "@/lib/utils";
import { useState } from "react";

import { getListAppsByIdApi, createAppApi, updateAppApi, deleteAppApi } from "@/lib/api";

export const useApiApp = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createApp = async (app: any) => {
    setIsLoading(true);
    const formatted = {
      name: app.name,
      application_id: app.applicationId,
      store_url: app.storeUrl,
      workspace_code: app.workspaceCode,
      have_event: app.haveEvent,
    };
    try {
      const response = await createAppApi({ app: formatted });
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
      // toast.error("Failed to create app");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updateApp = async (app: any) => {
    setIsLoading(true);
    const formatted = {
      app_code: app.appCode,
      name: app.name,
      application_id: app.applicationId,
      store_url: app.storeUrl,
      workspace_code: app.workspaceCode,
      have_event: app.haveEvent,
    };
    try {
      const response = await updateAppApi({ app: formatted });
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
      // toast.error("Failed to create app");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const deleteApp = async (app: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: app.workspaceCode,
      app_code: app.appCode,
    };
    try {
      const response = await deleteAppApi({ payload: formatted });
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
      // toast.error("Failed to create app");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListApps = async ({
    // workspaceCode,
    page,
    search,
    from,
    to,
    limit,
  }: {
    // workspaceCode: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListAppsByIdApi({
        // workspaceCode,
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
        apps: response.data.records.map(formatApp),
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
    getListApps,
    createApp,
    updateApp,
    deleteApp,
  };
};
