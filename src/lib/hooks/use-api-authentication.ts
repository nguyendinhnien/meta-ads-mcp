// eslint-disable-no-unused-vars
"use client";

import {
  formatUser,
  formatApp,
  formatPage,
  formatCountry,
  formatGame,
  formatLimit,
  formatAdAccount,
  getCurrentDomain,
  formatAdvantageCreative,
  formatGGCurrencyConstant,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useCookies } from "react-cookie";
import { useState } from "react";
import jwt from "jsonwebtoken";
import { toast } from "sonner";
import type { UserConfig } from "@/lib/types";
import { normalizeCrossWorkspaceScope } from "@/lib/cross-workspace-scope";

import {
  enableSystemApi,
  updateLimitsApi,
  updatePromptsApi,
  signInApi,
  signInSocialApi,
  getMeApi,
  getUserInfoApi,
  getGeneralDataApi,
  getPromptsApi,
  getLimitsApi,
  getGeneralDataGoogleApi,
} from "@/lib/api";
const access_token_name = "the_creator_access_token_" + process.env.NEXT_PUBLIC_ENVIRONMENT;

export const useApiAuthentication = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [cookies, setCookie, removeCookie] = useCookies([access_token_name]);
  const { keys, setKeys } = useKeys();

  const signIn = async (username: string, password: string, captcha: string) => {
    if (username.trim().length < 3 || password.trim().length < 3) {
      toast.error("Please provide the username/password");
      return;
    }
    setIsLoading(true);
    try {
      const res = await signInApi(username, password, captcha);

      // Get sid
      if (res.result == "success") {
        const mainDomain = getCurrentDomain();

        const workspaces = res.workspaces || [];

        setCookie(access_token_name, res.access_token, {
          path: "/",
          ...(mainDomain !== "localhost" && !/^[\d.]+$/.test(mainDomain)
            ? { domain: "." + mainDomain }
            : {}),
        });

        const decoded = jwt.decode(res.access_token);
        const user = {
          ...(typeof decoded === "object" && decoded !== null ? decoded : {}),
        };
        if (user) {
          const u = {
            userCode: user.user_code,
            username: user.username,
            email: user.email,
            fullName: user.full_name,
            avatar: user.avatar,
            manage_ad_accounts: user.manage_ad_accounts,
            manage_games: user.manage_games,
            manage_apps: user.manage_apps,
            manage_pages: user.manage_pages,
            workspaces: workspaces,
            permission: user.permission,
          };
          setKeys((prevKeys) => ({ ...prevKeys, userInfo: formatUser(u) || undefined }));
        }
      } else {
        if (res.error) {
          toast.error(res.error.description);
        }
        return { result: "fail", errorMessage: "" };
      }
      return { result: "success", errorMessage: "", access_token: res.access_token };
    } catch (error: unknown) {
      setIsError(true);
      if (error instanceof Error) {
        console.error("Error fetching data:", error.message);
      } else {
        console.error("Unknown error occurred");
      }
      toast.error("Failed to fetch");
      return { result: "error", errorMessage: "Failed to fetch" };
    } finally {
      setIsLoading(false);
    }
  };

  const getUserInfo = async (params?: { force: boolean }) => {
    try {
      const res = await getUserInfoApi();

      // Get sid
      if (res.result == "success") {
        const user = res.user;

        if (user) {
          // Cross-workspace governance role from Python BE /auth/me. Best-
          // effort: when the call fails (BE down, missing endpoint on older
          // env, etc.), leave governanceRole undefined so callers fall back
          // to the legacy `permission.admin` gate.
          let governanceRole: UserConfig["governanceRole"] | undefined;
          let crossWorkspaceScope = undefined;
          try {
            const meRes = await getMeApi();
            if (meRes && typeof meRes === "object" && "governance_role" in meRes) {
              governanceRole =
                (meRes as { governance_role?: UserConfig["governanceRole"] }).governance_role ??
                null;
            }
            if (meRes && typeof meRes === "object" && "cross_workspace_scope" in meRes) {
              crossWorkspaceScope = normalizeCrossWorkspaceScope(
                (meRes as { cross_workspace_scope?: unknown }).cross_workspace_scope,
              );
            }
          } catch (_e) {
            // swallow — governanceRole stays undefined
          }

          const u = {
            ...keys?.userInfo,
            fullName: user.full_name,
            avatar: user.avatar,
            permission: user.permission,
            manage_ad_accounts: user.manage_ad_accounts,
            manage_games: user.manage_games,
            manage_apps: user.manage_apps,
            manage_pages: user.manage_pages,
            ...(user.management && { management: user.management }),
            workspaces: user.workspaces,
            ...(governanceRole !== undefined && { governanceRole }),
          };

          const res = await getGeneralDataApi(params);
          /* setKeys((prevKeys) => ({
            ...prevKeys,
            userInfo: formatUser(u) || undefined,
          })); */

          // Get Data
          // setTimeout(async () => {
          //   setKeys((prevKeys) => ({
          //     ...prevKeys,
          //     userInfo: formatUser(u) || undefined,
          //     apps: res.apps.map(formatApp) || undefined,
          //     pages: res.pages.map(formatPage) || undefined,
          //     countries: res.countries.map(formatCountry) || undefined,
          //     games: res.games.map(formatGame) || undefined,
          //     limits: res.limits.map(formatLimit) || undefined,
          //     advantageCreatives: res.advantage_creatives.map(formatAdvantageCreative) || undefined,
          //     adAccounts: res.adAccounts.map(formatAdAccount) || undefined,
          //   }));
          // }, 2000);

          const resGoogle = await getGeneralDataGoogleApi();
          const languages =
            (resGoogle.google_languages || []).map((lang: any) => ({
              label: lang.LanguageName,
              value: lang.LanguageID.toString(),
              languageCode: lang.LanguageCode,
            })) || [];
          languages.sort((a: any, b: any) => a.label.localeCompare(b.label));
          const locations =
            (resGoogle.google_locations || []).map((geo: any) => ({
              label: geo.Name,
              value: geo.GeoID.toString(),
              countryCode: geo.CountryCode,
            })) || [];
          locations.sort((a: any, b: any) => a.label.localeCompare(b.label));

          // Set Google data after a short delay to avoid conflicts
          setTimeout(() => {
            setKeys((prevKeys) => ({
              ...prevKeys,
              googleLanguages: languages,
              googleLocations: locations,
              googleAdAccounts: resGoogle.google_ad_accounts || [],
              googleCurrencies: (resGoogle.google_currencies || []).map(formatGGCurrencyConstant),
              userInfo: formatUser(u) || undefined,
              ...(crossWorkspaceScope !== undefined && { crossWorkspaceScope }),
              apps: res.apps.map(formatApp) || undefined,
              pages: res.pages.map(formatPage) || undefined,
              countries: res.countries.map(formatCountry) || undefined,
              games: res.games.map(formatGame) || undefined,
              limits: res.limits.map(formatLimit) || undefined,
              advantageCreatives: res.advantage_creatives.map(formatAdvantageCreative) || undefined,
              adAccounts: res.adAccounts.map(formatAdAccount) || undefined,
            }));
          }, 1000);

          return formatUser(u);
        } else {
          return { result: "fail", errorMessage: "Unknown error" };
        }
      } else {
        if (res.error) {
          toast.error(res.error.description);
          return null;
        }
      }
      return { result: "success", errorMessage: "" };
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error("Error fetching data:", error.message);
      } else {
        console.error("Unknown error occurred");
      }
      toast.error("Failed to fetch");
      return { result: "error", errorMessage: "Failed to fetch" };
    } finally {
    }
  };
  const getGeneralData = async () => {
    try {
      const res = await getGeneralDataApi();

      // Get sid
      if (res.result == "success") {
        const apps = res.apps;
        if (apps) {
          setKeys((prevKeys) => ({ ...prevKeys, apps: apps.map(formatApp) || undefined }));
        }
        const pages = res.pages;
        if (pages) {
          setKeys((prevKeys) => ({ ...prevKeys, pages: pages.map(formatPage) || undefined }));
        }
        const limits = res.limits;
        if (limits) {
          setKeys((prevKeys) => ({ ...prevKeys, limits: limits.map(formatLimit) || undefined }));
        }
      } else {
        if (res.error) {
          toast.error(res.error.description);
          return { result: "fail", errorMessage: "" };
        }
      }
      return { result: "success", errorMessage: "", enableSystem: res.enable_system || 0 };
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error("Error fetching data:", error.message);
      } else {
        console.error("Unknown error occurred");
      }
      toast.error("Failed to fetch");
      return { result: "error", errorMessage: "Failed to fetch" };
    } finally {
    }
  };
  const getPrompts = async () => {
    try {
      setIsLoading(true);
      const res = await getPromptsApi();

      return { result: "success", errorMessage: "", prompts: res.prompts ?? [] };
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error("Error fetching data:", error.message);
      } else {
        console.error("Unknown error occurred");
      }
      toast.error("Failed to fetch");
      return { result: "error", errorMessage: "Failed to fetch" };
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithSocial = async (tokenSocial: string, state: string, social: string) => {
    if (tokenSocial.trim() == "" || social.trim() == "") {
      toast.error("Please provide the access token");
      return;
    }
    setIsLoading(true);
    try {
      const res = await signInSocialApi(tokenSocial, state, social);

      // Get sid
      if (res.result == "success") {
        const workspaces = res.workspaces || [];
        const mainDomain = getCurrentDomain();

        setCookie(access_token_name, res.access_token, {
          path: "/",
          ...(mainDomain !== "localhost" && !/^[\d.]+$/.test(mainDomain)
            ? { domain: "." + mainDomain }
            : {}),
        });
        const decoded = jwt.decode(res.access_token);
        const user = {
          ...(typeof decoded === "object" && decoded !== null ? decoded : {}),
        };
        if (user) {
          const u = {
            userCode: user.user_code,
            username: user.username,
            email: user.email,
            fullName: user.full_name,
            avatar: user.avatar,
            manage_ad_accounts: user.manage_ad_accounts,
            manage_games: user.manage_games,
            manage_apps: user.manage_apps,
            manage_pages: user.manage_pages,
            workspaces: workspaces,
          };
          setKeys((prevKeys) => ({ ...prevKeys, userInfo: formatUser(u) || undefined }));
        }
      } else {
        if (res.error) {
          toast.error(res.error.description);
          return { result: "fail", errorMessage: "" };
        }
      }
      return { result: "success", errorMessage: "", access_token: res.access_token };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to fetch");
      return { result: "error", errorMessage: "Failed to fetch" };
    } finally {
      setIsLoading(false);
    }
  };
  const signInWithAccessToken = (accessToken: string) => {
    if (accessToken.trim() == "") {
      toast.error("Please provide the access token");
      return;
    }
    setIsLoading(true);
    try {
      const mainDomain = getCurrentDomain();

      setCookie(access_token_name, accessToken, {
        path: "/",
        ...(mainDomain !== "localhost" && !/^[\d.]+$/.test(mainDomain)
          ? { domain: "." + mainDomain }
          : {}),
      });
      const decoded = jwt.decode(accessToken);
      const user = {
        ...(typeof decoded === "object" && decoded !== null ? decoded : {}),
      };
      if (user) {
        const u = {
          userCode: user.user_code,
          username: user.username,
          email: user.email,
          fullName: user.full_name,
          avatar: user.avatar,
          manage_ad_accounts: user.manage_ad_accounts,
          manage_games: user.manage_games,
          manage_apps: user.manage_apps,
          manage_pages: user.manage_pages,
        };
        setKeys((prevKeys) => ({ ...prevKeys, userInfo: formatUser(u) || undefined }));
      }
      return { result: "success", errorMessage: "" };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      // toast.error("Failed to fetch");
      return { result: "error", errorMessage: "Failed to fetch" };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = () => {
    const mainDomain = getCurrentDomain();

    removeCookie(access_token_name, {
      path: "/",
      ...(mainDomain !== "localhost" && !/^[\d.]+$/.test(mainDomain)
        ? { domain: "." + mainDomain }
        : {}),
    });
    // Remove all properties from keys object
    Object.keys(keys).forEach((key) => {
      delete keys[key as keyof typeof keys];
    });
    setKeys(keys);
  };

  const doEnableSystem = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      enable: payload.enable,
    };
    try {
      const res = await enableSystemApi({ payload: formatted });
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
  const doUpdateLimits = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      limits: payload.limits.map((it: any) => ({
        code: it.code,
        max_value: it.maxValue,
      })),
    };
    try {
      const res = await updateLimitsApi({ payload: formatted });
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
  const doUpdatePrompts = async (payload: any) => {
    setIsLoading(true);
    const formatted = {
      prompts: payload.prompts.map((it: any) => ({
        code: it.code,
        system_prompt: it.system_prompt,
      })),
    };
    try {
      const res = await updatePromptsApi({ payload: formatted });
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
    signIn,
    signInWithSocial,
    signInWithAccessToken,
    getUserInfo,
    signOut,
    getGeneralData,
    getPrompts,
    doEnableSystem,
    doUpdateLimits,
    doUpdatePrompts,
  };
};
