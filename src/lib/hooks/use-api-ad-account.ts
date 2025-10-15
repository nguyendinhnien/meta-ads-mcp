import { formatAdAccount } from "@/lib/utils";
import { useState } from "react";

import {
  getListAdAccountsByIdApi,
  createAdAccountApi,
  updateAdAccountApi,
  deleteAdAccountApi,
} from "@/lib/api";

export const useApiAdAccount = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createAdAccount = async (adAccount: any) => {
    setIsLoading(true);
    const formatted = {
      ad_account_name: adAccount.adAccountName,
      ad_account_id: adAccount.adAccountId,
      ad_account_type: adAccount.adAccountType,
      config: adAccount.config,
      ad_account_type: adAccount.adAccountType,
    };
    try {
      const response = await createAdAccountApi({ adAccount: formatted });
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
      // toast.error("Failed to create adAccount");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updateAdAccount = async (adAccount: any) => {
    setIsLoading(true);
    const formatted = {
      ad_account_code: adAccount.adAccountCode,
      ad_account_name: adAccount.adAccountName,
      ad_account_id: adAccount.adAccountId,
      ad_account_type: adAccount.adAccountType,
      config: adAccount.config,
      ad_account_type: adAccount.adAccountType,
    };
    try {
      const response = await updateAdAccountApi({ adAccount: formatted });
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
      // toast.error("Failed to create adAccount");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const deleteAdAccount = async (adAccount: any) => {
    setIsLoading(true);
    const formatted = {
      ad_account_code: adAccount.adAccountCode,
    };
    try {
      const response = await deleteAdAccountApi({ adAccount: formatted });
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
      // toast.error("Failed to create adAccount");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListAdAccounts = async ({
    page,
    search,
    from,
    to,
    limit,
  }: {
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListAdAccountsByIdApi({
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
        adAccounts: response.data.records.map(formatAdAccount),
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
    getListAdAccounts,
    createAdAccount,
    updateAdAccount,
    deleteAdAccount,
  };
};
