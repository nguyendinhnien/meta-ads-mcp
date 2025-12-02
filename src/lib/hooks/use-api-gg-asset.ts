import { useState } from "react";
import { 
  uploadGGImageApi,
  uploadGGVideoApi,
  getListGGImagesApi,
  getListGGImageAssetsApi,
  getListGGYoutubeVideosApi,
  getListGGYoutubeVideoAssetsApi,
  generateContentApi,
  translateContentApi,
  updateGGImageApi,
  updateGGVideoApi,
  syncGGVideoApi,
  cloneGGImageApi,
  cloneGGVideoApi,
  getListGGMediaTagsApi,
} from "@/lib/api-gg";
import { toast } from "sonner";
import { formatGGImageLibrary, formatGGYoutubeVideoLibrary, formatGGMediaTag } from "@/lib/utils";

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
    tags,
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
    tags?: string[];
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
        tags,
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

  const getListGGYoutubeVideoAssets = async ({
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
      const response = await getListGGYoutubeVideoAssetsApi({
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

  const getListGGYoutubeVideos = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    limit,
    inIds,
    gameId,
    author,
    tags,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
    inIds?: string[];
    gameId?: string;
    author?: string;
    tags?: string[];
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
        gameId,
        author,
        tags,
      });
      return {
        currentPage: Number(response.meta?.current_page),
        totalPages: Number(response.meta?.last_page),
        pageLimit: Number(response.meta?.per_page),
        totalRecords: Number(response.meta?.total),
        videos: response.data.map(formatGGYoutubeVideoLibrary),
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

  const translateContent = async ({
    workspaceCode,
    adAccountId,
    content,
    language,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    content: string;
    language: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await translateContentApi({ workspaceCode, adAccountId, content, language });
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error translating content:", error);
      toast.error("Cannot translate content");
      return null;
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

  const uploadGGImage = async (workspaceCode: string, adAccountId: string, game: string, tags: string[], file: File) => {
    setIsLoading(true);
    try {
      const response = await uploadGGImageApi(workspaceCode, adAccountId, game, tags, file);
      if (response.result !== "success") {
        toast.error(response.error || "Failed to upload image");
        return {
          result: "error",
          message: response.error || "Failed to upload image",
          data: response.data ?? null,
        };
      }
      return {
        result: response.result,
        data: response.data,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error uploading image:", error);
      toast.error("Failed to upload image");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const uploadGGVideo = async (workspaceCode: string, adAccountId: string, game: string, tags: string[], file: File) => {
    setIsLoading(true);
    try {
      const response = await uploadGGVideoApi(workspaceCode, adAccountId, game, tags, file);
      if (response.result !== "success") {
        toast.error(response.error || "Failed to upload video");
        return {
          result: "error",
          message: response.error || "Failed to upload video",
        };
      }
      return {
        result: response.result,
        data: response.data,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error uploading video:", error);
      toast.error("Failed to upload video");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const updateGGImage = async (assetId: string, tags: string[], shared?: number, status?: string) => {
    setIsLoading(true);
    try {
      const response = await updateGGImageApi(assetId, tags, shared, status);
      if (response.result !== "success") {
        toast.error(response.error?.description || "Failed to update image");
        return {
          result: "error",
          message: response.error?.description || "Failed to update image",
        };
      }
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error updating image:", error);
      toast.error("Failed to update image");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const updateGGVideo = async (assetId: string, tags: string[], shared?: number, status?: string) => {
    setIsLoading(true);
    try {
      const response = await updateGGVideoApi(assetId, tags, shared, status);
      if (response.result !== "success") {
        toast.error(response.error?.description || "Failed to update video");
        return {
          result: "error",
          message: response.error?.description || "Failed to update video",
        };
      }
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error updating video:", error);
      toast.error("Failed to update video");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const syncGGVideo = async (workspaceCode: string, adAccountId: string, videoId: string) => {
    setIsLoading(true);
    try {
      const response = await syncGGVideoApi({ workspaceCode, adAccountId, videoId });
      if (response.result !== "success") {
        toast.error(response.error?.description || "Failed to sync video");
        return {
          result: "error",
          message: response.error?.description || "Failed to sync video",
        };
      }
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error syncing video:", error);
      toast.error("Failed to sync video");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const cloneGGImage = async (workspaceCode: string, adAccountId: string, imageId: string) => {
    setIsLoading(true);
    try {
      const response = await cloneGGImageApi(workspaceCode, adAccountId, imageId);
      if (response.result !== "success") {
        toast.error(response.error?.description || "Failed to clone image");
        return {
          result: "error",
          message: response.error?.description || "Failed to clone image",
        };
      }
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error cloning image:", error);
      toast.error("Failed to clone image");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const cloneGGVideo = async (workspaceCode: string, adAccountId: string, videoId: string) => {
    setIsLoading(true);
    try {
      const response = await cloneGGVideoApi(workspaceCode, adAccountId, videoId);
      if (response.result !== "success") {
        toast.error(response.error?.description || "Failed to clone video");
        return {
          result: "error",
          message: response.error?.description || "Failed to clone video",
        };
      }
      return response;
    } catch (error) {
      setIsError(true);
      console.error("Error cloning video:", error);
      toast.error("Failed to clone video");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListGGMediaTags = async ({ workspaceCode, adAccountId, type, search }: { workspaceCode: string, adAccountId: string, type: 'image' | 'video', search?: string }) => {
    setIsLoading(true);
    try {
      const response = await getListGGMediaTagsApi({ workspaceCode, adAccountId, type, search });
      return response.data.map(formatGGMediaTag);
    } catch (error) {
      setIsError(true);
      console.error("Error getting media tags:", error);
      toast.error("Failed to get media tags");
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListGGImageAssets,
    getListGGImages,
    getListGGYoutubeVideoAssets,
    getListGGYoutubeVideos,
    generateContent,
    translateContent,
    uploadGGImage, 
    uploadGGVideo,
    updateGGImage,
    updateGGVideo,
    syncGGVideo,
    cloneGGImage,
    cloneGGVideo,
    getListGGMediaTags,
  };
}; 