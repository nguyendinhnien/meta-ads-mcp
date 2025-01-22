import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { UserConfig } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const generateBaseApiUrl = () => {
  return process.env.NEXT_PUBLIC_URL_API;
};

export const formatUser = (user: any) => {
  if (!user.userCode) {
    return null;
  }
  let obj = {
    userCode: user.userCode,
    username: user.username,
    fullName: user.fullName,
    avatar: user.avatar,
  };

  obj = {
    ...obj,
    ...(user.permission && { permission: user.permission ?? {} }),
    ...(user.manageAdAccounts && { manageAdAccounts: user.manageAdAccounts ?? {} }),
  };

  return obj as UserConfig;

};