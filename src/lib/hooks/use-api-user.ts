// use-api-user.ts
import { useState, useCallback } from "react";
import { formatUser } from "@/lib/utils";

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

// Type definitions for better type safety
interface ApiResponse<T = any> {
  result: string;
  error?: {
    code: string;
    description: string;
  };
  errorMessage?: string;
  data?: T;
  access_token?: string;
}

interface UserPermission {
  admin: 0 | 1;
}

interface FormattedUser {
  userCode: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatar: string;
  manage_ad_accounts: any[];
  manage_games: any[];
  manage_apps: any[];
  manage_pages: any[];
  workspaces: any[];
  permission: UserPermission;
}

interface ApiError {
  result: "error" | "fail";
  message?: unknown;
  error?: string;
  errorCode?: string;
}

interface ApiSuccess {
  result: "success" | string;
  errorCode?: string;
  error?: string;
}

type ApiResult<T = ApiSuccess> = T | ApiError;

// Shared error handler utility to reduce code duplication
const handleApiError = (
  error: unknown,
  setIsError: (value: boolean) => void,
  context: string,
): ApiError => {
  setIsError(true);
  console.error(`Error ${context}:`, error);
  return {
    result: "error",
    message: error,
  };
};

export const useApiUser = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [cookies, setCookie, removeCookie] = useCookies([access_token_name]);
  const { keys, setKeys } = useKeys();

  // Apply rerender-functional-setstate: Use useCallback to memoize functions
  // that don't depend on changing state, preventing unnecessary re-renders
  const getUsers = useCallback(async (params: any) => {
    setIsLoading(true);
    setIsError(false);

    const formatted = {
      ...params,
      workspace_code: params.workspaceCode,
    };

    try {
      const response: ApiResponse = await getUsersApi(formatted);

      // Apply js-early-exit: Check error conditions early
      if (response.result !== "success") {
        if (response.error) {
          return {
            error: response.error.description,
          };
        }
        throw new Error(response.errorMessage);
      }

      // Cache response.data to avoid repeated property access
      const data = response.data;
      return {
        currentPage: data.current_page,
        totalPages: data.total_pages,
        pageLimit: data.page_limit,
        users: data.records.map(formatUser),
      };
    } catch (error) {
      return handleApiError(error, setIsError, "fetch users");
    } finally {
      setIsLoading(false);
    }
  }, []); // Empty deps - function is stable
  const createUser = useCallback(async (payload: any) => {
    setIsLoading(true);
    setIsError(false);

    const formatted = {
      ...(payload.firstName ? { first_name: payload.firstName } : {}),
      ...(payload.lastName ? { last_name: payload.lastName } : {}),
      ...(payload.email ? { email: payload.email } : {}),
      ...(payload.password !== "" ? { password: payload.password } : {}),
      ...(payload.manageGames !== ""
        ? { manage_games: payload.manageGames }
        : { manage_games: [] }),
      ...(payload.managePages !== ""
        ? { manage_pages: payload.managePages }
        : { manage_pages: [] }),
      ...(payload.manageApps !== "" ? { manage_apps: payload.manageApps } : { manage_apps: [] }),
      permission: { admin: payload.role === "admin" ? 1 : 0 } as UserPermission,
    };

    try {
      const response: ApiResponse = await createUserApi({ payload: formatted });

      if (response.result !== "success") {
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
      return handleApiError(error, setIsError, "create user");
    } finally {
      setIsLoading(false);
    }
  }, []);
  const updateUser = useCallback(async (payload: any) => {
    setIsLoading(true);
    setIsError(false);

    const formatted = {
      user_code: payload.userCode,
      ...(payload.firstName ? { first_name: payload.firstName } : {}),
      ...(payload.lastName ? { last_name: payload.lastName } : {}),
      ...(payload.isActive !== undefined ? { active: payload.isActive } : {}),
      ...(payload.password !== "" ? { password: payload.password } : {}),
      ...(payload.manageGames !== ""
        ? { manage_games: payload.manageGames }
        : { manage_games: [] }),
      ...(payload.managePages !== ""
        ? { manage_pages: payload.managePages }
        : { manage_pages: [] }),
      ...(payload.manageApps !== "" ? { manage_apps: payload.manageApps } : { manage_apps: [] }),
      ...(payload.role !== undefined
        ? { permission: { admin: payload.role === "admin" ? 1 : 0 } as UserPermission }
        : {}),
    };

    try {
      const res: ApiResponse = await updateUserApi({ payload: formatted });

      if (res.result !== "success") {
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
      return handleApiError(error, setIsError, "update user");
    } finally {
      setIsLoading(false);
    }
  }, []);
  const updateUserPermission = useCallback(async (payload: any) => {
    setIsLoading(true);
    setIsError(false);

    const formatted = {
      user_code: payload.userCode,
      workspace_code: payload.workspaceCode,
      ...(payload.manageGames !== ""
        ? { manage_games: payload.manageGames }
        : { manage_games: [] }),
      ...(payload.managePages !== ""
        ? { manage_pages: payload.managePages }
        : { manage_pages: [] }),
      ...(payload.manageApps !== "" ? { manage_apps: payload.manageApps } : { manage_apps: [] }),
    };

    try {
      const res: ApiResponse = await updateUserPermissionApi({ payload: formatted });

      if (res.result !== "success") {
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
      return handleApiError(error, setIsError, "update user permission");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (payload: any): Promise<ApiResult> => {
      setIsLoading(true);
      setIsError(false);

      const formatted = {
        user_code: payload.userCode,
        ...(payload.firstName ? { first_name: payload.firstName } : {}),
        ...(payload.lastName ? { last_name: payload.lastName } : {}),
        ...(payload.oldPassword !== "" ? { old_password: payload.oldPassword } : {}),
        ...(payload.newPassword !== "" ? { new_password: payload.newPassword } : {}),
      };

      try {
        const res: ApiResponse = await updateProfileApi({ payload: formatted });

        if (res.result !== "success") {
          if (res.error) {
            return {
              result: "fail",
              errorCode: res.error.code,
              error: res.error.description,
            };
          }
          throw new Error(res.errorMessage);
        }

        // Handle successful response with token update
        const accessToken = res.access_token;
        if (accessToken) {
          setCookie(access_token_name, accessToken, { path: "/" });

          const decoded = jwt.decode(accessToken);
          const user = typeof decoded === "object" && decoded !== null ? decoded : {};

          if (Object.keys(user).length > 0) {
            const formattedUserData: FormattedUser = {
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

            // Apply rerender-functional-setstate: Use functional update
            setKeys((prevKeys) => ({
              ...prevKeys,
              userInfo: formatUser(formattedUserData) || undefined,
            }));
          }
        }

        return {
          result: res.result,
        };
      } catch (error) {
        return handleApiError(error, setIsError, "update profile");
      } finally {
        setIsLoading(false);
      }
    },
    [setCookie, setKeys],
  ); // Include dependencies that are used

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
