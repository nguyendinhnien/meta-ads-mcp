import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { CampaignConfig, UserConfig, AdAccountConfig } from "@/lib/types";
import axiosInstance from '@/lib/axios-instance';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


export const generateBaseApiUrl = () => {
  return process.env.NEXT_PUBLIC_URL_API;
};

export const formatUser = (data: any) => {
  if (!data.userCode) {
    return null;
  }
  let obj = {
    userCode: data.userCode,
    username: data.username,
    fullName: data.fullName,
    avatar: data.avatar,
  };

  obj = {
    ...obj,
    ...(data.permission && { permission: data.permission ?? {} }),
    ...(data.manageAdAccounts && { manageAdAccounts: data.manageAdAccounts ?? [] }),
  };

  return obj as UserConfig;

};

export const formatCampaign = (data: any) => {
  if (!data.campaign_code) {
    return null;
  }
  let obj = {
    campaignCode: data.campaign_code,
    campaignPlatformId: data.campaign_platform_id,
    campaignName: data.campaign_name,
    delivery: data.delivery,
    bidStrategy: data.bid_strategy,
    budget: data.budget,
    reach: data.reach,
    budgetRemain: data.budget_remain,
    status: data.status,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    isActive: data.is_active,
    adAccountId: data.ad_account_id,
    adAccount: formatAdAccount(data.ad_account),
  };

  return obj as CampaignConfig;

};
export const formatAdAccount = (data: any) => {
  if (!data.ad_account_code) {
    return null;
  }
  let obj = {
    adAccountCode: data.ad_account_code,
    adAccountId: data.ad_account_id,
    adAccountName: data.ad_account_name,
    adAccountType: data.ad_account_type,
    isActive: data.is_active,
  };

  return obj as AdAccountConfig;

};


export async function collectLog({adAccountId = '', userCode = '', log_action = '', extra_1 = '', extra_2 = '', extra_3 = '', extra_4 = '', extra_5 = ''}) {

  var url = generateBaseApiUrl() + '/v1/collect?';
  var path = replaceParam("code", window.location.href,"XXXXX");
  path = replaceParam("token", path,"XXXXX");
  url += 'path=' + encodeURIComponent(path);
  url += '&user_code=' + userCode;
  url += '&ad_account_id=' + adAccountId;
  url += '&log_action=' + log_action;
  url += '&extra_1=' + extra_1;
  url += '&extra_2=' + extra_2;
  url += '&extra_3=' + extra_3;
  url += '&extra_4=' + extra_4;
  url += '&extra_5=' + extra_5;
  try {
    const response = await axiosInstance.get(`${url}`);
    const data = response.data;
    if (data.result !== "success") {
      throw new Error(data.message);
    }
    return data;
  } catch (error) {
  } finally {
  }

}


function replaceParam(key: string, sourceURL: string, strReplace: string): string {
  let rtn = sourceURL.split("?")[0],
    param: string,
    params_arr: string[] = [],
    queryString = sourceURL.indexOf("?") !== -1 ? sourceURL.split("?")[1] : "";
  if (queryString !== "") {
    params_arr = queryString.split("&");
    for (let i = params_arr.length - 1; i >= 0; i -= 1) {
      param = params_arr[i].split("=")[0];
      if (param === key) {
        params_arr.splice(i, 1);
        if (strReplace != "") params_arr.push(key + "=" + strReplace);
      }
    }
    if (params_arr.length) rtn = rtn + "?" + params_arr.join("&");
  }
  return rtn;
}
export function formatCurrency(amount: number, locale: string = 'en-US', currency: string = 'USD'): string {
  // if amount is not a number, return empty string
  if (isNaN(amount)) return '';

  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}
export const formatNumberWithThousandSeparator = (number: number) => {
  // if number is not a number, return empty string
  if (isNaN(number) || number==0) return '';
  return new Intl.NumberFormat('en-US').format(number);
};

// create function to show date time in format from 2025-02-05T13:49:34+0700
export const formatDateTime = (dateTime: string) => {
  // if dateTime is not a string, return empty string
  if (typeof dateTime !== 'string') return '';
  // create new Date object from dateTime string
  const date = new Date(dateTime);
  // return formatted date time
  return date.toLocaleString();
};