// use-open-ai.ts
import { useState } from "react";
import { toast } from "sonner";
import { useCookies } from "react-cookie";
import { useRouter } from "next/navigation";
import { QueueConfig } from "@/lib/types";
// import {convertCampaignToFacebookPayload} from "@/lib/utils";

import {
  getListQueueByIdApi, runFacebookQueueApi, getStatsFacebookQueueByIdApi, doCreateQueueFacebookApi
} from "@/lib/api";
import { formatQueue } from "@/lib/utils";

export const useApiQueue = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListQueue = async ({adId, page, search, from, to, status}:{adId?: string;page?:number;search?:string; from?: string; to?:string; status?: string}) => {
    setIsLoading(true);
    try {
      const response = await getListQueueByIdApi({adId, page, search, from, to, status});
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        queue: response.data.records
          .map(formatQueue),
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
  const getStatsFacebookQueue = async () => {
    try {
      const response = await getStatsFacebookQueueByIdApi();
      if (response.result !="success") {
        throw new Error(response.errorMessage);
      }
      return {
        stats: response.stats,
      };
    } catch (error) {
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
    }
  };


  const runFacebookQueue = async () => {
      setIsLoading(true);

      try {
        const response = await runFacebookQueueApi();
        if (response.result !="success") {
          throw new Error(response.errorMessage);
        }
        return {
          result: response.result,
          stats: response.stats,
          action: response.action,
        };
      } catch (error) {
        setIsError(true);
        console.error("Error fetch:", error);
        toast.error("Failed to create queue");
        return {
          result: 'error',
          message: error,
        };
      } finally {
        setIsLoading(false);
      }
    };

    const doCreateQueueFacebook = async ({adAccountId, originalAdAccountId, fbCampaign, cloneCampaigns}:{adAccountId:any;originalAdAccountId:any;fbCampaign: any; cloneCampaigns: any}) => {
      setIsLoading(true);

      // Clone Image

      // Reformat campaign
      /* const campaignsFormatted = cloneCampaigns.map((campaign: any) => {
        const newCampaign = convertCampaignToFacebookPayload(campaign);
        return newCampaign;
      }); */

      try {
        const response = await doCreateQueueFacebookApi({adAccountId, originalAdAccountId, fbCampaign, campaigns: cloneCampaigns});
        if (response.result !="success") {
          throw new Error(response.errorMessage);
        }
        return {
          result: response.result,
          stats: response.stats,
        };
      } catch (error) {
        setIsError(true);
        console.error("Error fetch:", error);
        toast.error("Failed to create queue");
        return {
          result: 'error',
          message: error,
        };
      } finally {
        setIsLoading(false);
      }
    };

  return { isLoading, isError, getListQueue,runFacebookQueue, doCreateQueueFacebook, getStatsFacebookQueue };
};
