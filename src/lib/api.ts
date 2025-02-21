import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiUrl } from "@/lib/utils";
import { FileAssetConfig } from "@/lib/types";
import axios from "axios";
import qs from "qs";

export async function signInApi(username: string, password: string, captcha: string) {
  const url = generateBaseApiUrl() + "/v1/auth/login/";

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
export async function signInSocialApi(accessToken: string, state: string, social: string) {
  const url = generateBaseApiUrl() + "/v1/auth/login/" + social + "/";

  const fields = {
    access_token: accessToken,
    state,
    social,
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
  const url = generateBaseApiUrl() + `/v1/auth/info/`;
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
export async function getGeneralDataApi() {
  // version default v1
  const url = generateBaseApiUrl() + `/v1/general/data`;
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

export async function getListCampaignsByIdApi({
  adId,
  page,
  search,
  from,
  to,
}: {
  adId: string;
  page: number;
  search: string;
  from: string;
  to: string;
}) {
  const url = generateBaseApiUrl() + `/v1/campaigns/`;

  const fields = {
    ad_account_id: adId,
    page,
    search,
    from,
    to,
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
export async function getListQueueByIdApi({
  adId,
  page,
  search,
  from,
  to,
  status,
}: {
  adId?: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/queue/facebook/`;

  const fields = {
    ad_account_id: adId,
    page,
    search,
    from,
    to,
    status,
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
export async function getListAssetsApi({
  page,
  search,
  from,
  to,
  status,
}: {
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/assets/`;

  const fields = {
    page,
    search,
    from,
    to,
    status,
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
    console.error("getListAssetsApi Error:", error);
    throw error;
  }
}
export async function getStatsFacebookQueueByIdApi() {
  const url = generateBaseApiUrl() + `/v1/queue/facebook/stats/`;

  const fields = {};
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
export async function getFbListAdsetsApi({
  adAccountId,
  campaignId,
}: {
  adAccountId: string;
  campaignId: string;
}) {
  const url = generateBaseApiUrl() + `/v1/facebook/adsets/${adAccountId}/${campaignId}`;
  const fields = {};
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
export async function getFbListAdsApi({
  adAccountId,
  campaignId,
}: {
  adAccountId: string;
  campaignId: string;
}) {
  const url = generateBaseApiUrl() + `/v1/facebook/ads/${adAccountId}/${campaignId}`;
  const fields = {};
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
export async function getFbAudiencesApi({ adAccountId }: { adAccountId: string }) {
  const url = generateBaseApiUrl() + `/v1/facebook/audiences/${adAccountId}`;
  const fields = {};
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
export async function getFbCampaignApi({
  adAccountId,
  campaignId,
}: {
  adAccountId: string;
  campaignId: string;
}) {
  const url = generateBaseApiUrl() + `/v1/facebook/campaigns/${adAccountId}/${campaignId}`;
  const fields = {};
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
export async function getCampaignByCampaignIdApi({ campaignCode }: { campaignCode: string }) {
  const url = generateBaseApiUrl() + `/v1/campaigns/${campaignCode}`;

  const fields = {};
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

export async function doSyncCampaignApi({ adId }: { adId: string }) {
  const url = generateBaseApiUrl() + "/v1/campaigns/sync/";
  const fields = {
    ad_id: adId,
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
export async function createAssetApi({ asset }: { asset: any }) {
  const url = generateBaseApiUrl() + "/v1/assets/";
  const fields = {
    ...asset,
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
export async function doCreateQueueFacebookApi({
  adAccountId,
  originalAdAccountId,
  fbCampaign,
  campaigns,
}: {
  adAccountId: any;
  originalAdAccountId: any;
  fbCampaign: any;
  campaigns: any;
}) {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/";
  const fields = {
    ad_account_id: adAccountId,
    original_ad_account_id: originalAdAccountId,
    campaigns,
    fb_campaign: fbCampaign,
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
export async function runFacebookQueueApi() {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/run/";
  const fields = {};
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

export async function uploadFileApi({
  formData,
  onUploadProgress,
  cancelToken,
}: {
  formData: any;
  onUploadProgress: any;
  cancelToken: any;
}) {
  const url = generateBaseApiUrl() + "/v1/file/";

  try {
    const response = await axiosInstance.post(url, formData, {
      onUploadProgress,
      cancelToken,
    });
    return response;
  } catch (error) {
    console.error("uploadFileApi Error:", error);
    throw error;
  }
}
