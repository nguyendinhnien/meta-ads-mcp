// use-open-ai.ts
import { FileAssetConfig } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useCookies } from "react-cookie";
import { useState } from "react";
import { toast } from "sonner";

import { createAssetApi } from "@/lib/api";
import { formatAsset } from "@/lib/utils";

export const useApiAsset = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createAsset = async ({ files }: { files: FileAssetConfig[] }) => {
    setIsLoading(true);

    try {
      const response = await createAssetApi({
        files,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      toast.error("Failed to create queue");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, isError, createAsset };
};
