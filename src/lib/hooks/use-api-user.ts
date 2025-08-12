// use-open-ai.ts
import { formatUser } from "@/lib/utils";
import { useState } from "react";

import {
  getUsersApi,
  createUserApi,
  updateUserApi,
  updateUserPermissionApi,
  updateProfileApi,
} from "@/lib/api";
import { useKeys } from "@/providers/keys-provider";
import { useCookies } from "react-cookie";
import jwt from "jsonwebtoken";

const access_token_name = "the_creator_access_token_" + process.env.NEXT_PUBLIC_ENVIRONMENT;

export const useApiUser = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [cookies, setCookie, removeCookie] = useCookies([access_token_name]);
  const { keys, setKeys } = useKeys();

  const getUsers = async (params: any) => {
    setIsLoading(true);
    const formatted = {
      ...params,
      workspace_code: params.workspaceCode,
    };
    try {
      const response = await getUsersApi(formatted);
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
      ...(payload.manageGames != "" ? { manage_games: payload.manageGames } : { manage_games: [] }),
      ...(payload.managePages != "" ? { manage_pages: payload.managePages } : { manage_pages: [] }),
      ...(payload.manageApps != "" ? { manage_apps: payload.manageApps } : { manage_apps: [] }),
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
      ...(payload.managePages != "" ? { manage_pages: payload.managePages } : { manage_pages: [] }),
      ...(payload.manageApps != "" ? { manage_apps: payload.manageApps } : { manage_apps: [] }),
      ...(payload.role != undefined
        ? { permission: { admin: payload.role == "admin" ? 1 : 0 } }
        : {}),
      // permission: { admin: payload.role == "admin" ? 1 : 0 },
    };
    try {
      const res = await updateUserApi({ payload: formatted });
      if (res.result != "success") {
        if (res.error) {
          return {
            error: res.error.description,
          };
        }
        throw new Error(res.errorMessage);
      }

      return {
        result: res.result,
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
  const updateUserPermission = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      user_code: payload.userCode,
      workspace_code: payload.workspaceCode,
      ...(payload.manageGames != "" ? { manage_games: payload.manageGames } : { manage_games: [] }),
      ...(payload.managePages != "" ? { manage_pages: payload.managePages } : { manage_pages: [] }),
      ...(payload.manageApps != "" ? { manage_apps: payload.manageApps } : { manage_apps: [] }),
    };
    try {
      const res = await updateUserPermissionApi({ payload: formatted });
      if (res.result != "success") {
        if (res.error) {
          return {
            error: res.error.description,
          };
        }
        throw new Error(res.errorMessage);
      }

      return {
        result: res.result,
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

  const updateProfile = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      user_code: payload.userCode,
      ...(payload.firstName ? { first_name: payload.firstName } : {}),
      ...(payload.lastName ? { last_name: payload.lastName } : {}),
      ...(payload.oldPassword != "" ? { old_password: payload.oldPassword } : {}),
      ...(payload.newPassword != "" ? { new_password: payload.newPassword } : {}),
    };
    try {
      const res = await updateProfileApi({ payload: formatted });
      if (res.result != "success") {
        if (res.error) {
          return {
            result: "fail",
            errorCode: res.error.code,
            error: res.error.description,
          };
        }
        throw new Error(res.errorMessage);
      }

      setCookie(access_token_name, res.access_token, { path: "/" });
      const decoded = jwt.decode(res.access_token);
      const user = {
        ...(typeof decoded === "object" && decoded !== null ? decoded : {}),
      };
      if (user) {
        const u = {
          userCode: user.user_code,
          username: user.username,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          fullName: user.full_name,
          avatar: user.avatar,
          manage_ad_accounts: user.manage_ad_accounts,
          manage_games: user.manage_games,
          manage_apps: user.manage_apps,
          manage_pages: user.manage_pages,
          workspaces: user.workspaces,
          permission: user.permission,
        };
        setKeys((prevKeys) => ({ ...prevKeys, userInfo: formatUser(u) || undefined }));
      }

      return {
        result: res.result,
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
    updateProfile,
    updateUserPermission,
  };
};
