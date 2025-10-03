import { useState } from "react";
import { getListGGImagesApi, getListGGYoutubeVideosApi, generateContentApi, getListGGImageAssetsApi } from "@/lib/api-gg";
import { toast } from "sonner";
import { formatGGImageLibrary } from "@/lib/utils";

export const useApiGGAsset = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListGGImageAssets = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    limit,
    inIds,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
    inIds?: string[];
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGImageAssetsApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        limit,
        inIds,
      });
      return {
        currentPage: Number(response.meta?.current_page),
        totalPages: Number(response.meta?.last_page),
        pageLimit: Number(response.meta?.per_page),
        totalRecords: Number(response.meta?.total),
        images: response.data,
        ids: response.data?.map((image: any) => image.id || image.resource_name) || [],
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching GG image assets:", error);
      toast.error("Cannot load image asset list");
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  const getListGGImages = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    limit,
    aspectRatio,
    inIds = [],
    gameId,
    author,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
    aspectRatio?: string;
    inIds?: string[];
    gameId?: string;
    author?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGImagesApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        limit,
        aspectRatio,
        inIds,
        gameId,
        author,
      });
      return {
        currentPage: Number(response.meta?.current_page),
        totalPages: Number(response.meta?.last_page),
        pageLimit: Number(response.meta?.per_page),
        totalRecords: Number(response.meta?.total),
        images: response.data.map(formatGGImageLibrary),
        ids: response.data?.map((image: any) => image.id || image.resource_name) || [],
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching GG images:", error);
      toast.error("Cannot load image list");
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  const getListGGYoutubeVideos = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    limit,
    inIds = [],
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
    inIds?: string[];
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGYoutubeVideosApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        limit,
        inIds,
      });
      return {
        currentPage: Number(response.meta?.current_page),
        totalPages: Number(response.meta?.last_page),
        pageLimit: Number(response.meta?.per_page),
        totalRecords: Number(response.meta?.total),
        videos: response.data || [],
        ids: response.data?.map((video: any) => video.id || video.resource_name) || [],
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching GG YouTube videos:", error);
      toast.error("Cannot load YouTube video list");
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  const generateContent = async ({
    workspaceCode,
    adAccountId,
    contentType,
    prompt,
    language,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    contentType: string;
    prompt: string;
    language?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await generateContentApi({
        workspaceCode,
        adAccountId,
        contentType,
        prompt,
        language,
      });
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error generating content:", error);
      toast.error("Cannot generate content");
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListGGImageAssets,
    getListGGImages,
    getListGGYoutubeVideos,
    generateContent,
  };
}; 