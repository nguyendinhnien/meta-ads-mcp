// use-open-ai.ts
import { formatTag } from "@/lib/utils";
import { useState } from "react";

import { getListTagsByIdApi, linkTagApi, unLinkTagApi } from "@/lib/api";
import { toast } from "sonner";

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

  const linkTag = async ({
    tag,
    assetCode,
    campaignCode,
  }: {
    tag: string;
    assetCode?: string;
    campaignCode?: string;
  }) => {
    setIsLoading(true);
    const formattedPayload = {
      tag,
      asset_code: assetCode,
      campaign_code: campaignCode,
    };
    try {
      const response = await linkTagApi(formattedPayload);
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
  const unLinkTag = async ({
    tag,
    assetCode,
    campaignCode,
  }: {
    tag: string;
    assetCode?: string;
    campaignCode?: string;
  }) => {
    setIsLoading(true);
    const formattedPayload = {
      tag,
      asset_code: assetCode,
      campaign_code: campaignCode,
    };
    try {
      const response = await unLinkTagApi(formattedPayload);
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

  return {
    isLoading,
    isError,
    getListTags,
    linkTag,
    unLinkTag,
  };
};
