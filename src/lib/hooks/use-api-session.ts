import { formatSession, reFormatFileAsset } from "@/lib/utils";
import { useState } from "react";

import {
  getListSessionsByIdApi,
  createSessionApi,
  updateSessionApi,
  deleteSessionApi,
  getSessionApi,
  copySessionApi,
  deleteSessionGalleryApi,
} from "@/lib/api";

export const useApiSession = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const createSession = async (session: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: session.workspaceCode,
      app_id: session.appId,
      session_title: session.sessionTitle,
      session_mode: session.sessionMode,
      creative_introduction: session.creativeIntroduction,
      creative_interest: session.creativeInterest,
      creative_location: session.creativeLocation,
      prompt_instruction: session.promptInstruction,
      latest_task_prompt: session.latestTaskPrompt,
      prompt_tags: session.promptTags,
      ref_images: session.refImages,
      ref_identity_images: session.refIdentityImages,
      prompt_gallery: session.promptGallery,
      creative_trees: session.creativeTrees,
      brainstorms: session.brainstorms,
      game_id: session.gameId,
    };
    try {
      const response = await createSessionApi({ payload: formatted });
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
        session: formatSession(response.data.session),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to create session");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updateSession = async (session: any) => {
    setIsLoading(true);
    const formatted = {
      session_code: session.sessionCode,
      app_id: session.appId,
      session_title: session.sessionTitle,
      session_mode: session.sessionMode,
      creative_introduction: session.creativeIntroduction,
      creative_interest: session.creativeInterest,
      creative_location: session.creativeLocation,
      prompt_instruction: session.promptInstruction,
      latest_task_prompt: session.latestTaskPrompt,
      prompt_tags: session.promptTags,
      ref_images: session.refImages,
      ref_identity_images: session.refIdentityImages,
      prompt_gallery: session.promptGallery.map((img: any) => reFormatFileAsset(img)),
      creative_trees: session.creativeTrees,
      brainstorms: session.brainstorms,
      game_id: session.gameId,
    };
    try {
      const response = await updateSessionApi({ payload: formatted });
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
        // session: formatSession(response.data.session),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to create session");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const deleteSession = async (session: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: session.workspaceCode,
      session_code: session.sessionCode,
    };
    try {
      const response = await deleteSessionApi({ payload: formatted });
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
      // toast.error("Failed to create session");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const deleteSessionGallery = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      workspace_code: payload.workspaceCode,
      session_code: payload.sessionCode,
      file_code: payload.fileCode,
    };
    try {
      const response = await deleteSessionGalleryApi({ payload: formatted });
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
      // toast.error("Failed to create session");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const copySession = async ({ sessionCode }: { sessionCode: string }) => {
    setIsLoading(true);
    try {
      const response = await copySessionApi({ session_code: sessionCode });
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
        session: formatSession(response.data.session),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to create session");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListSessions = async ({
    workspaceCode,
    page,
    search,
    from,
    to,
    limit,
  }: {
    workspaceCode: string;
    page?: number;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
  }) => {
    setIsLoading(true);
    try {
      const response = await getListSessionsByIdApi({
        workspaceCode,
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
        sessions: response.data.records.map(formatSession),
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {
        error: "Failed to fetch sessions",
      };
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };
  const viewSession = async ({ sessionCode }: { sessionCode: string }) => {
    setIsLoading(true);
    try {
      const response = await getSessionApi({
        session_code: sessionCode,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
        session: formatSession(response.data),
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
    getListSessions,
    createSession,
    updateSession,
    deleteSession,
    deleteSessionGallery,
    viewSession,
    copySession,
  };
};
