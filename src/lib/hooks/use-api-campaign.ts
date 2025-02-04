// use-open-ai.ts
import { useState } from "react";
import { toast } from "sonner";
import { useCookies } from "react-cookie";
import { useRouter } from "next/navigation";
import { CampaignConfig } from "@/lib/types";

import {
  getListCampaignsByIdApi, doSyncCampaignApi
} from "@/lib/api";
import { formatCampaign } from "@/lib/utils";

export const useApiCampaign = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListCampaigns = async ({adId, page, search}:{adId: string;page:number;search:string}) => {
    setIsLoading(true);
    try {
      const response = await getListCampaignsByIdApi({adId, page, search});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        campaigns: response.data.records
          .map(formatCampaign),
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
  const doSyncCampaign = async ({adId}:{adId: string}) => {
    setIsLoading(true);
    try {
      const response = await doSyncCampaignApi({adId});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        campaigns: response.data.records
          .map(formatCampaign),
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

  return { isLoading, isError, getListCampaigns, doSyncCampaign };
};
