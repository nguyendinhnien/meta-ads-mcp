// use-open-ai.ts
import { WorkspaceConfig } from "@/lib/types";
import { useState } from "react";
import { toast } from "sonner";

import { createWorkspaceApi, updateWorkspaceApi, getListWorkspacesApi } from "@/lib/api";
import { formatWorkspace } from "@/lib/utils";

export const useApiWorkspace = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createWorkspace = async (workspace: WorkspaceConfig) => {
    setIsLoading(true);
    const formattedFile = {
      workspace_name: workspace.name,
    };
    try {
      const response = await createWorkspaceApi({ workspace: formattedFile });
      if (response.result != "success") {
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
  const updateWorkspace = async (workspace: WorkspaceConfig) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: workspace.workspaceCode,
      name: workspace.name,
    };
    try {
      const response = await updateWorkspaceApi({ workspace: formatted });
      if (response.result != "success") {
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
      const response = await updateWorkspaceApi({ workspace: formatted });
      if (response.result != "success") {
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
  }: {
    page?: number;
    search?: string;
    from?: string;
    to?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListWorkspacesApi({ page, search, from, to });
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
      return {};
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
    updateAccessTokenWorkspace,
    getListWorkspaces,
  };
};
