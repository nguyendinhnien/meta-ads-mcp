import { useState } from "react";
import { getListGGImagesApi, getListGGYoutubeVideosApi } from "@/lib/api-gg";
import { toast } from "sonner";

export const useApiGGAsset = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getListGGImages = async ({
    workspaceCode,
    adAccountId,
    page,
    search,
    limit,
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGImagesApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        limit,
      });
      
      return {
        currentPage: Number(response.meta?.current_page),
        totalPages: Number(response.meta?.last_page),
        pageLimit: Number(response.meta?.per_page),
        totalRecords: Number(response.meta?.total),
        images: response.data || [],
        ids: response.data?.map((image: any) => image.id || image.resource_name) || [],
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetching GG images:", error);
      toast.error("Không thể tải danh sách hình ảnh");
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
  }: {
    workspaceCode: string;
    adAccountId?: string;
    page?: number;
    search?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListGGYoutubeVideosApi({
        workspaceCode,
        adAccountId,
        page,
        search,
        limit,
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
      toast.error("Không thể tải danh sách video YouTube");
      return {};
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getListGGImages,
    getListGGYoutubeVideos,
  };
}; 