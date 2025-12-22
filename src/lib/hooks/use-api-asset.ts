// use-open-ai.ts
import { FileAssetConfig, AssetConfig } from "@/lib/types";
import { useState } from "react";
import { toast } from "sonner";

import {
  createAssetApi,
  updateAssetApi,
  removeAssetApi,
  getListAssetsApi,
  getAssetApi,
} from "@/lib/api";
import { formatAsset, convertCamelToSnake } from "@/lib/utils";
import { FeaturesConst } from "@/constants/build-config";

export const useApiAsset = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createAsset = async (workspaceCode: string, file: FileAssetConfig, adAccountId: string) => {
    setIsLoading(true);
    const formattedAsset = {
      asset_name: file.originalName,
      file_code: file.fileCode,
      asset_type: file.fileType,
      ad_account_id: adAccountId,
      creative_action: "INSTALL_MOBILE_APP",
      creative_titles: [],
      creative_bodies: [],
      is_shared: FeaturesConst.libraryShared ? 0 : 1, // Default is non-shared if libraryShared enabled
    };
    try {
      const response = await createAssetApi({ workspaceCode, asset: formattedAsset });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
      }
      return {
        result: response.result,
        asset: formatAsset(response.data),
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
  const updateAsset = async (workspaceCode: string, asset: AssetConfig) => {
    setIsLoading(true);
    const formattedAsset = {
      asset_code: asset.assetCode,
      asset_name: asset.assetName,
      creative_action: asset.creativeAction,
      creative_titles: asset.creativeTitles,
      creative_bodies: asset.creativeBodies,
      creative_placements: convertCamelToSnake(asset.creativePlacements),
      advanced_creative: convertCamelToSnake(asset.advancedCreative),
      is_shared: asset.isShared ? 1 : 0,
    };
    try {
      const response = await updateAssetApi({ workspaceCode, asset: formattedAsset });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to update asset");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const removeAsset = async (asset: AssetConfig) => {
    setIsLoading(true);
    const formattedAsset = {
      asset_code: asset.assetCode,
    };
    try {
      const response = await removeAssetApi({ asset: formattedAsset });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to remove asset");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const viewAsset = async ({ assetCode }: { assetCode: string }) => {
    setIsLoading(true);
    try {
      const response = await getAssetApi({
        asset_code: assetCode,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
        asset: formatAsset(response.data),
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

  const getListAssets = async ({
    workspaceCode,
    page,
    search,
    from,
    to,
    tag,
    adAccountId,
    includeStatus,
    view,
    assetCodes,
    force,
    limit,
  }: {
    workspaceCode: string;
    adAccountId: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    tag?: string;
    includeStatus?: string;
    view?: string;
    assetCodes?: string[];
    force?: number; // Force refresh
    limit?: number; // Limit for pagination
  }) => {
    setIsLoading(true);
    try {
      const response = await getListAssetsApi({
        workspaceCode,
        page,
        search,
        from,
        to,
        tag,
        includeStatus,
        adAccountId,
        view,
        assetCodes,
        force,
        limit,
      });
      if (response.result != "success") {
        if (response.error.description) {
          toast.error(response.error.description);
        } else if (response.message) {
          toast.error(response.message);
        }
        return {};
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
      return {
        error: "Failed to fetch assets",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    createAsset,
    updateAsset,
    removeAsset,
    getListAssets,
    viewAsset,
  };
};
