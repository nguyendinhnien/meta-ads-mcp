// use-open-ai.ts
import { useState } from "react";

import {
  doAIMachineGenerateApi,
  doAIMachineGenerateIdeaTreeApi,
  doAIMachineGenerateBrainstormApi,
  doAIMachineGenerateFBCampaignApi,
  doAIMachineGenerateTextApi,
  doAIMachineGenerateIdeaApi,
} from "@/lib/api";
import { toast } from "sonner";

export const useApiAI = () => {
  const [isLoadingGenerate, setIsLoadingGenerate] = useState(false);
  const [isLoadingIdeaTree, setIsLoadingIdeaTree] = useState(false);
  const [isLoadingBrainstorm, setIsLoadingBrainstorm] = useState(false);
  const [isError, setIsError] = useState(false);

  const doAIMachineGenerate = async ({
    action,
    workspaceCode,
    adAccountId,
    instruction,
    customPrompt,
    images,
    imagesIdentity,
    options,
    ratio,
    expanded,
    gameId,
  }: {
    action: string;
    workspaceCode: string;
    adAccountId: string;
    instruction: string;
    customPrompt?: string;
    images?: string[];
    imagesIdentity?: string[];
    options?: any;
    ratio?: string;
    expanded?: boolean;
    gameId?: string;
  }) => {
    setIsLoadingGenerate(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateApi({
        action,
        workspaceCode,
        adAccountId,
        instruction,
        customPrompt,
        images,
        imagesIdentity,
        options,
        ratio,
        expanded,
        gameId,
      });
      if (response.result != "success") {
        if (response.error?.description) {
          toast.error(response.error.description);
        } else if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        // toast.success("AI machine generated successfully");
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
      setIsLoadingGenerate(false);
    }
  };
  const doAIMachineGenerateText = async ({
    action,
    workspaceCode,
    assetCode,
    customPrompt,
    options,
  }: {
    action: string;
    workspaceCode: string;
    assetCode: string;
    customPrompt?: string;
    options?: any;
  }) => {
    setIsLoadingGenerate(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateTextApi({
        action,
        workspaceCode,
        assetCode,
        customPrompt,
        options,
      });
      if (response.result != "success") {
        if (response.error?.description) {
          toast.error(response.error.description);
        } else if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        // toast.success("AI machine generated successfully");
      }

      return {
        result: response.result,
        name: response.name ?? "",
        primaryTexts: response.primary_texts ?? [],
        headlines: response.headlines ?? [],
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Error",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoadingGenerate(false);
    }
  };
  const doAIMachineGenerateIdeaTree = async ({
    workspaceCode,
    adAccountId,
    treeDepth,
    interest,
    location,
    introduction,
    customPrompt,
    images,
    options,
  }: {
    workspaceCode: string;
    adAccountId: string;
    treeDepth: number;
    introduction: string;
    interest: string;
    location: string;
    customPrompt: string;
    images: string[];
    options: any;
  }) => {
    setIsLoadingIdeaTree(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateIdeaTreeApi({
        workspaceCode,
        adAccountId,
        treeDepth,
        introduction,
        interest,
        location,
        customPrompt,
        images,
        options,
      });
      if (response.result != "success") {
        if (response.error?.description) {
          toast.error(response.error.description);
        } else if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        toast.success("Generate idea tree successfully");
      }

      return {
        result: response.result,
        idea_tree: response.idea_tree,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Error",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoadingIdeaTree(false);
    }
  };
  const doAIMachineGenerateBrainstorm = async ({
    workspaceCode,
    adAccountId,
    treeDepth,
    interest,
    location,
    introduction,
    customPrompt,
    images,
    options,
  }: {
    workspaceCode: string;
    adAccountId: string;
    treeDepth: number;
    introduction: string;
    interest: string;
    location: string;
    customPrompt: string;
    images: string[];
    options: any;
  }) => {
    setIsLoadingBrainstorm(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateBrainstormApi({
        workspaceCode,
        adAccountId,
        treeDepth,
        introduction,
        interest,
        location,
        customPrompt,
        images,
        options,
      });
      if (response.result != "success") {
        if (response.error?.description) {
          toast.error(response.error.description);
        } else if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        toast.success("Generate brainstorm tree successfully");
      }

      return {
        result: response.result,
        idea_tree: response.idea_tree,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Error",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoadingBrainstorm(false);
    }
  };
  const doAIMachineGenerateIdea = async ({
    customPrompt,
    images,
    options,
  }: {
    customPrompt: string;
    images: string[];
    options: any;
  }) => {
    setIsLoadingGenerate(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateIdeaApi({
        customPrompt,
        images,
        options,
      });
      if (response.result != "success") {
        if (response.error?.description) {
          toast.error(response.error.description);
        } else if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        toast.success("Generate Idea tree successfully");
      }

      return {
        result: response.result,
        prompt: response.prompt,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Error",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoadingGenerate(false);
    }
  };

  const doAIMachineGenerateFBCampaign = async ({
    workspaceCode,
    adAccountId,
    templateName,
    country,
    gameId,
    appCode,
    pageCode,
    dailyBudget,
    assetCodes,
    creatorMode,
    introduction,
    savedAudiences,
    totalCampaigns,
    options,
  }: {
    workspaceCode: string;
    adAccountId: string;
    templateName: string;
    country: string;
    gameId: string;
    appCode: string;
    pageCode: string;
    dailyBudget: number;
    assetCodes: string[];
    creatorMode: string;
    introduction: string;
    savedAudiences: any[];
    totalCampaigns: number;
    options: any;
  }) => {
    setIsLoadingBrainstorm(true);
    try {
      // toast.info("Please wait while syncing campaigns and adsets...");

      const response = await doAIMachineGenerateFBCampaignApi({
        workspaceCode,
        adAccountId,
        templateName,
        country,
        gameId,
        appCode,
        pageCode,
        dailyBudget,
        assetCodes,
        creatorMode,
        introduction,
        savedAudiences,
        totalCampaigns,
        options,
      });
      if (response.result != "success") {
        if (response.error?.description) {
          toast.error(response.error.description);
        } else if (response.error) {
          toast.error(response.error);
        } else if (response.message) {
          toast.error(response.message);
        }
        return { error: "Error" };
      } else {
        toast.success("Generate brainstorm tree successfully");
      }

      return {
        result: response.result,
        campaigns: response.campaigns,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Error",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoadingBrainstorm(false);
    }
  };

  return {
    isLoadingGenerate,
    isLoadingIdeaTree,
    isLoadingBrainstorm,
    isError,
    doAIMachineGenerate,
    doAIMachineGenerateText,
    doAIMachineGenerateIdeaTree,
    doAIMachineGenerateBrainstorm,
    doAIMachineGenerateFBCampaign,
    doAIMachineGenerateIdea,
  };
};

