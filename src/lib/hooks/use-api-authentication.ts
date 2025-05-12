// eslint-disable-no-unused-vars
"use client";

import {
  formatUser,
  formatApp,
  formatPage,
  formatCountry,
  formatGame,
  formatLimit,
} from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useCookies } from "react-cookie";
import { useState } from "react";
import jwt from "jsonwebtoken";
import { toast } from "sonner";

import { signInApi, signInSocialApi, getUserInfoApi, getGeneralDataApi } from "@/lib/api";
import { umask } from "node:process";

export const useApiAuthentication = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [cookies, setCookie, removeCookie] = useCookies(["the_creator_access_token"]);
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
        setCookie("the_creator_access_token", res.access_token, { path: "/" });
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
            manageAdAccounts: user.manage_ad_accounts,
            workspaces: user.workspaces,
          };
          setKeys((prevKeys) => ({ ...prevKeys, userInfo: formatUser(u) || undefined }));
        }
      } else {
        if (res.error) {
          toast.error(res.error.description);
        }
        return { result: "fail", errorMessage: "" };
      }
      return { result: "success", errorMessage: "" };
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

  const getUserInfo = async () => {
    try {
      const res = await getUserInfoApi();

      // Get sid
      if (res.result == "success") {
        const user = res.user;

        if (user) {
          const u = {
            ...keys?.userInfo,
            fullName: user.full_name,
            avatar: user.avatar,
            permission: user.permission,
            manageAdAccounts: user.manage_ad_accounts,
            workspaces: user.workspaces,
          };

          const res = await getGeneralDataApi();
          /* setKeys((prevKeys) => ({
            ...prevKeys,
            userInfo: formatUser(u) || undefined,
          })); */

          // Get Data
          setKeys((prevKeys) => ({
            ...prevKeys,
            userInfo: formatUser(u) || undefined,
            apps: res.apps.map(formatApp) || undefined,
            pages: res.pages.map(formatPage) || undefined,
            countries: res.countries.map(formatCountry) || undefined,
            games: res.games.map(formatGame) || undefined,
            limits: res.limits.map(formatLimit) || undefined,
          }));
          /* setTimeout(async () => {
            setKeys((prevKeys) => ({
              ...prevKeys,
              userInfo: formatUser(u) || undefined,
              apps: res.apps.map(formatApp) || undefined,
              pages: res.pages.map(formatPage) || undefined,
              countries: res.countries.map(formatCountry) || undefined,
              games: res.games.map(formatGame) || undefined,
              limits: res.limits.map(formatLimit) || undefined,
            }));
          }, 5000); */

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
      } else {
        if (res.error) {
          toast.error(res.error.description);
          return { result: "fail", errorMessage: "" };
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
        setCookie("the_creator_access_token", res.access_token, { path: "/" });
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
            manageAdAccounts: user.manage_ad_accounts,
          };
          setKeys((prevKeys) => ({ ...prevKeys, userInfo: formatUser(u) || undefined }));
        }
      } else {
        if (res.error) {
          toast.error(res.error.description);
          return { result: "fail", errorMessage: "" };
        }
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
    removeCookie("the_creator_access_token", { path: "/" });
    // remove property userInfo from keys
    delete keys?.userInfo;
    setKeys(keys);
  };

  return { isLoading, isError, signIn, signInWithSocial, getUserInfo, signOut, getGeneralData };
};
