import { formatGame, formatSession } from "@/lib/utils";
import { useState } from "react";

import { getGameApi, getListGamesByIdApi, updateGameApi } from "@/lib/api";

export const useApiGame = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const updateGame = async (game: any) => {
    setIsLoading(true);
    const formatted = {
      appNameID: game.appNameID,
      introduction: game.introduction,
      files: game.files,
    };
    try {
      const response = await updateGameApi({ game: formatted });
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
      // toast.error("Failed to create page");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getListGames = async ({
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
      const response = await getListGamesByIdApi({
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
        games: response.data.records.map(formatGame),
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

  const viewGame = async ({ gameId }: { gameId: string }) => {
    setIsLoading(true);
    try {
      const response = await getGameApi({
        game_id: gameId,
      });
      if (response.result != "success") {
        throw new Error(response.errorMessage);
      }
      return {
        result: response.result,
        game: formatGame(response.data),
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
    getListGames,
    updateGame,
    viewGame,
  };
};
