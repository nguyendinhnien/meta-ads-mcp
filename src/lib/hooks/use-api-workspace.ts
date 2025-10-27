import { useState } from "react";

import {
  createWorkspaceApi,
  updateWorkspaceApi,
  assignUserWorkspaceApi,
  getListWorkspacesApi,
  deleteWorkspaceApi,
} from "@/lib/api";
import { formatWorkspace } from "@/lib/utils";

export const useApiWorkspace = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createWorkspace = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: payload.workspaceCode,
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.isActive != undefined ? { is_active: payload.isActive } : {}),
      ...(payload.pagesSelected ? { pages: payload.pagesSelected } : {}),
      ...(payload.appsSelected ? { apps: payload.appsSelected } : {}),
      ...(payload.gamesSelected ? { games: payload.gamesSelected } : {}),
      ...(payload.countriesSelected ? { countries: payload.countriesSelected } : {}),
      ...(payload.adAccountsSubmit ? { ad_accounts: payload.adAccountsSubmit } : {}),
      ...(payload.accessToken ? { access_token: payload.accessToken } : {}),
    };
    try {
      const response = await createWorkspaceApi({ payload: formatted });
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
      // toast.error("Failed to create workspace");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updateWorkspace = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: payload.workspaceCode,
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.telegramId ? { telegram_id: payload.telegramId } : {}),
      ...(payload.isActive != undefined ? { is_active: payload.isActive } : {}),
      ...(payload.pagesSelected ? { pages: payload.pagesSelected } : {}),
      ...(payload.appsSelected ? { apps: payload.appsSelected } : {}),
      ...(payload.gamesSelected ? { games: payload.gamesSelected } : {}),
      ...(payload.countriesSelected ? { countries: payload.countriesSelected } : {}),
      ...(payload.adAccountsSubmit ? { ad_accounts: payload.adAccountsSubmit } : {}),
      ...(payload.accessToken ? { access_token: payload.accessToken } : {}),
      ...(payload.googleAdsKey ? { google_api_key: payload.googleAdsKey } : {}),
    };

    try {
      const response = await updateWorkspaceApi({ payload: formatted });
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
      // toast.error("Failed to create workspace");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const assignUserWorkspace = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: payload.workspaceCode,
      user_code: payload.userCode,
      role: payload.role,
    };
    try {
      const response = await assignUserWorkspaceApi({ payload: formatted });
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
      // toast.error("Failed to create workspace");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updateAccessTokenWorkspace = async ({
    workspaceCode,
    accessToken,
  }: {
    workspaceCode: string;
    accessToken: string;
  }) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: workspaceCode,
      access_token: accessToken,
    };
    try {
      const response = await updateWorkspaceApi({ payload: formatted });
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
      // toast.error("Failed to create workspace");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const deleteWorkspace = async (workspace: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: workspace.workspaceCode,
    };
    try {
      const response = await deleteWorkspaceApi({ workspace: formatted });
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
      // toast.error("Failed to create workspace");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListWorkspaces = async ({
    page,
    search,
    from,
    to,
    position,
    limit = 20,
    isActive,
  }: {
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    position?: string;
    limit?: number;
    isActive?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListWorkspacesApi({
        page,
        search,
        from,
        to,
        position,
        limit,
        isActive,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        workspaces: response.data.records.map(formatWorkspace),
      };
    } catch (error) {

      setIsError(true);
      console.error("Error fetch:", error);
      return { result: "error", message: error };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    createWorkspace,
    updateWorkspace,
    assignUserWorkspace,
    deleteWorkspace,
    updateAccessTokenWorkspace,
    getListWorkspaces,
  };
};
