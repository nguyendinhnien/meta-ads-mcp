// use-open-ai.ts
import { useState } from "react";

import {
  formatApp,
  formatCampaign,
  formatAdsetCreator,
  formatCountry,
  formatGame,
  formatLimit,
  formatPage,
  formatAdsetObj,
  formatAdCreator,
  formatAdObj,
  formatAsset,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { doAIMachineGenerateApi } from "@/lib/api";
import { toast } from "sonner";

export const useApiAI = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const doAIMachineGenerate = async ({
    action,
    workspaceCode,
    adAccountId,
    instruction,
    customPrompt,
    images,
    options,
    ratio,
  }: {
    action: string;
    workspaceCode: string;
    adAccountId: string;
    instruction: string;
    customPrompt: string;
    images: string[];
    options: any;
    ratio: string;
  }) => {
    setIsLoading(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateApi({
        action,
        workspaceCode,
        adAccountId,
        instruction,
        customPrompt,
        images,
        options,
        ratio,
      });
      if (response.result != "success") {
        if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        toast.success("AI machine generated successfully");
      }

      return {
        result: response.result,
        files: response.files,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Error",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    doAIMachineGenerate,
  };
};
