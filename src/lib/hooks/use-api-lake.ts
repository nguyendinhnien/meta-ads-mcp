import { useState } from "react";
import { toast } from "sonner";
import { getLakeFoldersApi, getLakeAssetsApi, syncLakeAssetApi } from "@/lib/api";

export interface LakeFolder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface LakeAsset {
  id: string;
  name: string;
  description: string;
  mimeType: string;
  size: number;
  thumbnailUrl: string;
  previewUrl: string;
  downloadUrl: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  uaAssetCode?: string;
}

export const useApiLake = () => {
  const [isLoading, setIsLoading] = useState(false);

  const getLakeFolders = async (adAccountId: string): Promise<LakeFolder[]> => {
    setIsLoading(true);
    try {
      const data = await getLakeFoldersApi({ adAccountId });
      // API returns array directly (no { result, data } wrapper)
      return Array.isArray(data) ? data : [];
    } catch (error: any) {
      console.error("Error fetching Lake folders:", error);
      const message = error?.response?.data?.message || "Failed to fetch Lake folders";
      toast.error(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const getLakeAssets = async (params: {
    adAccountId: string;
    folderId?: string;
    page?: number;
    limit?: number;
    q?: string;
  }): Promise<{
    items: LakeAsset[];
    total: number;
    page: number;
    totalPages: number;
  }> => {
    setIsLoading(true);
    try {
      const data = await getLakeAssetsApi(params);
      // API returns { items, total, page, limit, totalPages } directly
      return {
        items: data?.items ?? [],
        total: data?.total ?? 0,
        page: data?.page ?? 1,
        totalPages: data?.totalPages ?? 0,
      };
    } catch (error: any) {
      console.error("Error fetching Lake assets:", error);
      const message = error?.response?.data?.message || "Failed to fetch Lake assets";
      toast.error(message);
      return { items: [], total: 0, page: 1, totalPages: 0 };
    } finally {
      setIsLoading(false);
    }
  };

  const syncLakeAsset = async (payload: {
    lakeId: string;
    downloadUrl: string;
    workspaceCode: string;
    adAccountId: string;
    assetName: string;
  }): Promise<{ asset_code: string } | null> => {
    try {
      const data = await syncLakeAssetApi({
        lake_id: payload.lakeId,
        downloadUrl: payload.downloadUrl,
        workspace_code: payload.workspaceCode,
        ad_account_id: payload.adAccountId,
        asset_name: payload.assetName,
      });
      toast.success(data?.already_synced ? "Asset already synced" : "Asset synced");
      return data?.data ?? null;
    } catch (error: any) {
      console.error("Error syncing Lake asset:", error);
      const message =
        error?.response?.data?.error?.description ||
        error?.response?.data?.message ||
        "Failed to sync asset";
      toast.error(message);
      return null;
    }
  };

  return { isLoading, getLakeFolders, getLakeAssets, syncLakeAsset };
};
