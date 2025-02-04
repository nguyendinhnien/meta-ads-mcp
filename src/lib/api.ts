import axios from "axios";
import axiosInstance from '@/lib/axios-instance';
import { generateBaseApiUrl } from "@/lib/utils";
import {UserConfig} from "@/lib/types";
import qs from "qs";

export async function signInApi(username: string, password: string, captcha: string) {

  const url = generateBaseApiUrl()+"/v1/auth/login";

  const fields = {
    username,
    password,
    captcha,
  };

  try {
    const response = await axiosInstance.post(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console.error("signInApi Error:", error);
    throw error;
  }

}

export async function getUserInfoApi() {

  // version default v1
  const url = generateBaseApiUrl() + `/v1/auth/info`;
  const query = qs.stringify({});

  try {
    if (!url) {
      throw new Error("Invalid URL");
    }
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {

    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
    // throw error;
  }
}


export async function getListCampaignsByIdApi({adId, page, search}:{adId:string; page:number; search:string}) {

  const url = generateBaseApiUrl() + `/v1/campaigns/`;

  const fields = {
    ad_account_id: adId, page, search
  };
  const query = qs.stringify(fields);

  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console.error("getListCampaignsByIdApi Error:", error);
    throw error;
  }

}

export async function doSyncCampaignApi({adId}:{adId:string}) {

  const url = generateBaseApiUrl()+"/v1/campaign/sync/";
  const fields = {
    adId,
  };

  try {
    const response = await axiosInstance.post(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console.error("signInApi Error:", error);
    throw error;
  }

}
