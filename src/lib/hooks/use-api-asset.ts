// use-open-ai.ts
import { FileAssetConfig } from "@/lib/types";
import { useState } from "react";
import { toast } from "sonner";

import { createAssetApi, getListAssetsApi } from "@/lib/api";
import { formatAsset } from "@/lib/utils";

export const useApiAsset = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createAsset = async (workspaceCode: string, asset: FileAssetConfig) => {
    setIsLoading(true);
    const formattedFile = {
      asset_name: asset.fileName,
      file_code: asset.fileCode,
      asset_type: asset.fileType,
    };
    try {
      const response = await createAssetApi({ workspaceCode, asset: formattedFile });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to create asset");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListAssets = async ({
    workspaceCode,
    page,
    search,
    from,
    to,
    status,
  }: {
    workspaceCode: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    status?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListAssetsApi({ workspaceCode, page, search, from, to, status });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        assets: response.data.records.map(formatAsset),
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

  return { isLoading, isError, createAsset, getListAssets };
};
