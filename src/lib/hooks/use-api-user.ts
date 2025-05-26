// use-open-ai.ts
import { formatUser } from "@/lib/utils";
import { useState } from "react";

import { getUsersApi, createUserApi, updateUserApi } from "@/lib/api";
import { toast } from "sonner";

export const useApiUser = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getUsers = async (params: any) => {
    setIsLoading(true);
    try {
      const response = await getUsersApi(params);
      if (response.result != "success") {
        if (response.error) {
          return {
            error: response.error.description,
          };
        }
        throw new Error(response.errorMessage);
      }
      return {
        currentPage: response.data.current_page,
        totalPages: response.data.total_pages,
        pageLimit: response.data.page_limit,
        users: response.data.records.map(formatUser),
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
  const createUser = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      ...(payload.firstName ? { first_name: payload.firstName } : {}),
      ...(payload.lastName ? { last_name: payload.lastName } : {}),
      ...(payload.email ? { email: payload.email } : {}),
      ...(payload.password != "" ? { password: payload.password } : {}),
      permission: { admin: payload.role == "admin" ? 1 : 0 },
    };
    try {
      const response = await createUserApi({ payload: formatted });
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
      // toast.error("Failed to create user");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };
  const updateUser = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      user_code: payload.userCode,
      ...(payload.firstName ? { first_name: payload.firstName } : {}),
      ...(payload.lastName ? { last_name: payload.lastName } : {}),
      ...(payload.isActive != undefined ? { active: payload.isActive } : {}),
      ...(payload.password != "" ? { password: payload.password } : {}),
      ...(payload.manageGames != "" ? { manage_games: payload.manageGames } : { manage_games: [] }),
      permission: { admin: payload.role == "admin" ? 1 : 0 },
    };
    try {
      const response = await updateUserApi({ payload: formatted });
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
      // toast.error("Failed to create user");
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getUsers,
    createUser,
    updateUser,
  };
};
