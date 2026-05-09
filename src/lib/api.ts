import {
  collectErrorLog,
  generateBaseApiTrackingUrl,
  generateBaseApiUrl,
  generateBaseOptimizerUrl,
  getAuthToken,
} from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import axios from "axios";
import qs from "qs";

// Wrap console_error locally so every error logged in this file
// will also be sent to `collectErrorLog`. This ensures we don't
// miss adding manual calls in every catch block.
const console_error = (...args: any[]) => {
  try {
    const message =  typeof args[1] === "object" ? JSON.stringify(args[1], Object.getOwnPropertyNames(args[1])) : JSON.stringify(args);
    const title = args[0];
    collectErrorLog({ title, message });
  } catch (e) {
    // ignore
  }
};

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

    console_error("signInApi", error);
    throw error;
  }
}
export async function signInSocialApi(token: string, state: string, social: string) {
  const url = generateBaseApiUrl() + "/v1/auth/login/" + social + "/";

  const fields = {
    token,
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
    console_error("signInApi", error);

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

    console_error("getUserInfoApi", error);

    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
    // throw error;
  }
}

// Python BE GET /api/v1/auth/me — returns the JWT payload (`user_info`)
// alongside the cross-workspace `governance_role` derived from the user's
// membership in the GOVERNANCE workspace. Used to gate admin-v2 mutating
// endpoints (principles archive/restore/approve) without re-deriving from
// the workspace list. JWT is auto-attached by the request interceptor.
export async function getMeApi() {
  const url = generateBaseApiTrackingUrl() + "/auth/me";
  try {
    const response = await axiosInstance.get(url, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("getMeApi error:", error);
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
  }
}
export async function getGeneralDataApi(params?: { force: boolean }) {
  // version default v1
  const url = generateBaseApiUrl() + `/v1/general/data`;
  const query = qs.stringify(params ?? {});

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
    console_error("getGeneralDataApi", error);
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
    // throw error;
  }
}
export async function getPromptsApi(params?: { force: boolean }) {
  // version default v1
  const url = generateBaseApiUrl() + `/v1/general/prompts`;
  const query = qs.stringify(params ?? {});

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
    console_error("getPromptsApi", error);
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
    // throw error;
  }
}
export async function getGeneralDataGoogleApi() {
  // version default v1
  const url = generateBaseApiUrl() + `/v1/general/data-google`;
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
    console_error("getGeneralDataGoogleApi", error);
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
  }
}
export async function getLimitsApi() {
  // version default v1
  const url = generateBaseApiUrl() + `/v1/admin/limits`;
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
    console_error("getLimitsApi", error);
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    throw error;
    // throw error;
  }
}

export async function getListCampaignsApi({
  workspaceCode,
  adAccountId,
  gameId,
  country,
  page,
  search,
  from,
  to,
  limit,
  ids,
  budgetStrategy,
  platform,
  countries,
  games,
  status,
  include_ids,
}: {
  workspaceCode: string;
  adAccountId: string;
  country?: string;
  gameId?: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
  ids?: string[];
  budgetStrategy?: string;
  platform?: string;
  countries?: string[];
  games?: string[];
  include_ids?: string[];
  status?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/campaigns/`;

  const fields = {
    ad_account_id: adAccountId,
    workspace_code: workspaceCode,
    game_id: gameId,
    country,
    page,
    search,
    from,
    to,
    limit,
    ids,
    budget_strategy: budgetStrategy,
    platform,
    countries,
    games,
    status,
    include_ids,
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
    console_error("getListCampaignsApi", error);
    throw error;
  }
}
export async function getListAdsetsApi({
  workspaceCode,
  adAccountId,
  gameId,
  country,
  page,
  search,
  search_campaign,
  from,
  to,
  limit,
  ids,
  budgetStrategy,
  platform,
  countries,
  games,
  status,
  include_ids,
  getDaysInsight,
}: {
  workspaceCode: string;
  adAccountId: string;
  country?: string;
  gameId?: string;
  page?: number;
  search?: string;
  search_campaign?: string;
  from?: string;
  to?: string;
  limit?: number;
  ids?: string[];
  budgetStrategy?: string;
  platform?: string;
  countries?: string[];
  games?: string[];
  include_ids?: string[];
  status?: string;
  getDaysInsight?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/campaigns/adsets/`;

  const fields = {
    ad_account_id: adAccountId,
    workspace_code: workspaceCode,
    game_id: gameId,
    country,
    page,
    search,
    search_campaign,
    from,
    to,
    limit,
    ids,
    budget_strategy: budgetStrategy,
    platform,
    countries,
    games,
    status,
    include_ids,
    get_days_insight: getDaysInsight,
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
    console_error("getListAdsetsApi", error);
    throw error;
  }
}
export async function getListAdsApi({
  workspaceCode,
  adAccountId,
  gameId,
  country,
  page,
  search,
  search_campaign,
  from,
  to,
  limit,
  ids,
  budgetStrategy,
  platform,
  countries,
  games,
  status,
  include_ids,
  getDaysInsight,
}: {
  workspaceCode: string;
  adAccountId: string;
  country?: string;
  gameId?: string;
  page?: number;
  search?: string;
  search_campaign?: string;
  from?: string;
  to?: string;
  limit?: number;
  ids?: string[];
  budgetStrategy?: string;
  platform?: string;
  countries?: string[];
  games?: string[];
  include_ids?: string[];
  status?: string;
  getDaysInsight?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/campaigns/ads/`;

  const fields = {
    ad_account_id: adAccountId,
    workspace_code: workspaceCode,
    game_id: gameId,
    country,
    page,
    search,
    search_campaign,
    from,
    to,
    limit,
    ids,
    budget_strategy: budgetStrategy,
    platform,
    countries,
    games,
    status,
    include_ids,
    get_days_insight: getDaysInsight,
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

    console_error("getListAdsApi", error);
    throw error;
  }
}
export async function getOverviewCampaignsApi({
  workspaceCode,
  adAccountId,
  gameId,
  country,
  // page,
  search,
  from,
  to,
  // limit,
  // ids,
  // budgetStrategy,
  platform,
}: {
  workspaceCode: string;
  adAccountId: string;
  country?: string;
  gameId?: string;
  // page?: number;
  search?: string;
  from?: string;
  to?: string;
  // limit?: number;
  // ids?: string[];
  // budgetStrategy?: string;
  platform?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/campaigns/overview/`;

  const fields = {
    ad_account_id: adAccountId,
    workspace_code: workspaceCode,
    game_id: gameId,
    country,
    // page,
    search,
    from,
    to,
    // limit,
    // ids,
    // budget_strategy: budgetStrategy,
    platform,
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
    console_error("getOverviewCampaignsApi", error);
    throw error;
  }
}

export async function getListTagsByIdApi({ workspaceCode }: { workspaceCode: string }) {
  const url = generateBaseApiUrl() + `/v1/tag/${workspaceCode}`;

  const fields = {
    order_by: "tag",
    order_type: "asc",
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
    console_error("getListTagsByIdApi", error);
    throw error;
  }
}
export async function getUsersApi(params: any) {
  const url = generateBaseApiUrl() + `/v1/users/`;

  const fields = {
    order_by: "tag",
    order_type: "asc",
    ...params,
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
    console_error("getUsersApi", error);
    throw error;
  }
}

export async function createUserApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + "/v1/users/";
  const fields = {
    ...payload,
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
    console_error("createUserApi", error);
    throw error;
  }
}
export async function updateUserApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/users/${payload.user_code}`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateUserApi", error);
    throw error;
  }
}
export async function updateUserPermissionApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/users/permission/${payload.user_code}`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    // Collection Error logs
    collectErrorLog({
      title: 'updateUserPermissionApi',
      message: JSON.stringify(error),
    });
    console_error("updateUserPermissionApi", error);
    throw error;
  }
}
export async function updateProfileApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/users/profile`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {

    console_error("updateProfileApi", error);
    throw error;
  }
}

export async function getListQueueByIdApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  from,
  to,
  status,
  group,
  id,
  limit,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
  group?: number;
  id?: number;
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/queue/facebook/`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    from,
    to,
    status,
    group,
    id,
    limit,
    order_by: "created_time",
    order_type: "desc",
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
    console_error("getListQueueByIdApi", error);
    throw error;
  }
}
export async function getListQueueGroupApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  from,
  to,
  status,
  country,
  gameId,
  member,
  action,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
  country?: string;
  gameId?: string;
  member?: string;
  action?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/queue/facebook/group/`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    from,
    to,
    status_approval_workflow: status,
    country,
    game_id: gameId,
    member,
    action,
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

    console_error("getListQueueGroupApi", error);
    throw error;
  }
}
export async function getQueueGroupApi({ idQueueGroup }: { idQueueGroup: number }) {
  const url = generateBaseApiUrl() + `/v1/queue/facebook/group/${idQueueGroup}`;

  const query = qs.stringify({});

  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console_error("getQueueGroupApi", error);
    throw error;
  }
}
export async function getListAssetsApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  from,
  to,
  tag,
  includeStatus,
  view,
  assetCodes = [],
  force,
  limit = 30, // Default limit
}: {
  workspaceCode: string;
  adAccountId: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  tag?: string;
  includeStatus?: string;
  view?: string;
  assetCodes?: string[];
  force?: number; // Force refresh
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/assets/`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page_limit: limit,
    page,
    search,
    from,
    to,
    tag,
    include_status: includeStatus,
    view,
    asset_codes: assetCodes ? assetCodes.join(",") : "",
    force,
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
    console_error("getListAssetsApi", error);
    throw error;
  }
}
export async function getListWorkspacesApi({
  limit,
  page,
  search,
  from,
  to,
  position,
  isActive,
}: {
  limit: number;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  position?: string;
  isActive?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/workspaces/`;

  const fields = {
    limit,
    page,
    search,
    from,
    to,
    position,
    is_active: isActive,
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
    console_error("getListWorkspacesApi", error);
    throw error;
  }
}
export async function getStatsFacebookQueueByIdApi({ workspaceCode }: { workspaceCode: string }) {
  const url = generateBaseApiUrl() + `/v1/queue/facebook/stats/`;

  const fields = {
    workspace_code: workspaceCode,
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

    console_error("getStatsFacebookQueueByIdApi", error);
    return [];
    // throw error;
  }
}
export async function getFbListAdsetsApi({
  workspaceCode,
  adAccountId,
  campaignId,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignId: string;
}) {
  const url =
    generateBaseApiUrl() + `/v1/facebook/adsets/${workspaceCode}/${adAccountId}/${campaignId}`;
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

    console_error("getFbListAdsetsApi", error);
    if (axios.isAxiosError(error)) {
      return { errorMessage: error.message };
    }
    throw error;
  }
}
export async function getFbListAdsApi({
  workspaceCode,
  adAccountId,
  getAsset,
  campaignId,
  adId,
}: {
  workspaceCode: string;
  adAccountId: string;
  getAsset?: boolean;
  campaignId?: string;
  adId?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/facebook/ads/${workspaceCode}/${adAccountId}`;
  const fields = {
    campaignId,
    adId,
    get_asset: getAsset ? 1 : 0,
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
    console_error("getFbListAdsApi", error);
    throw error;
  }
}

export async function getFbAudiencesApi({
  workspaceCode,
  adAccountId,
}: {
  workspaceCode: string;
  adAccountId: string;
}) {
  const url = generateBaseApiUrl() + `/v1/facebook/audiences/${workspaceCode}/${adAccountId}`;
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
    console_error("getFbAudiencesApi", error);
    throw error;
  }
}

export async function getFbSavedAudiencesApi({
  workspaceCode,
  adAccountId,
  force = 0,
}: {
  workspaceCode: string;
  adAccountId: string;
  force?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/facebook/saved_audiences/${workspaceCode}/${adAccountId}`;
  const fields = { force };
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
    console_error("getFbSavedAudiencesApi", error);
    throw error;
  }
}

export async function getFbCampaignApi({
  workspaceCode,
  adAccountId,
  campaignId,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignId: string;
}) {
  const url =
    generateBaseApiUrl() + `/v1/facebook/campaigns/${workspaceCode}/${adAccountId}/${campaignId}`;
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
    console_error("getFbCampaignApi", error);
    throw error;
  }
}
export async function getFbCampaignCreatorApi({
  workspaceCode,
  adAccountId,
  campaignId,
  adsetId,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignId: string;
  adsetId?: string;
}) {
  const url =
    generateBaseApiUrl() +
    `/v1/facebook/campaigns/${workspaceCode}/${adAccountId}/${campaignId}/creator/`;
  const fields = { adset_id: adsetId };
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
    console_error("getFbCampaignApi", error);
    throw error;
  }
}
export async function getCampaignByCampaignIdApi({
  campaignCode,
  fields,
}: {
  campaignCode: string;
  fields?: any;
}) {
  const url = generateBaseApiUrl() + `/v1/campaigns/${campaignCode}`;

  const query = qs.stringify(fields ?? {});

  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console_error("getCampaignByCampaignIdApi", error);
    throw error;
  }
}
export async function getCampaignEvaluationApi({ id, fields }: { id: string; fields?: any }) {
  const url = generateBaseApiUrl() + `/v1/campaigns/ai/${id}`;

  const query = qs.stringify(fields ?? {});

  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console_error("getCampaignByCampaignIdApi", error);
    throw error;
  }
}

export async function doSyncCampaignApi({
  workspaceCode,
  adAccountId,
}: {
  workspaceCode: string;
  adAccountId: string;
}) {
  const url = generateBaseApiUrl() + "/v1/campaigns/sync/";
  const fields = {
    ad_id: adAccountId,
    workspace_code: workspaceCode,
    full: 1,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}
export async function createAssetApi({
  workspaceCode,
  asset,
}: {
  workspaceCode: string;
  asset: any;
}) {
  const url = generateBaseApiUrl() + "/v1/assets/";
  const fields = {
    ...asset,
    workspace_code: workspaceCode,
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
    console_error("createAssetApi", error);
    throw error;
  }
}

export async function getAssetApi({ asset_code }: { asset_code: string }) {
  const url = generateBaseApiUrl() + `/v1/assets/${asset_code}`;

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
    console_error("getListSessionsByIdApi", error);
    throw error;
  }
}

export async function linkTagApi(payload: any) {
  const url = generateBaseApiUrl() + "/v1/tag/link";

  try {
    const response = await axiosInstance.post(url, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("linkTagApi", error);
    throw error;
  }
}
export async function unLinkTagApi(payload: any) {
  const url = generateBaseApiUrl() + "/v1/tag/unlink";

  try {
    const response = await axiosInstance.post(url, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("unLinkTagApi", error);
    throw error;
  }
}
export async function updateAssetApi({
  workspaceCode,
  asset,
}: {
  workspaceCode: string;
  asset: any;
}) {
  const url = generateBaseApiUrl() + "/v1/assets/" + asset.asset_code;
  const fields = {
    ...asset,
    workspace_code: workspaceCode,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateAssetApi", error);
    throw error;
  }
}
export async function removeAssetApi({ asset }: { asset: any }) {
  const url = generateBaseApiUrl() + "/v1/assets/" + asset.asset_code;

  try {
    const response = await axiosInstance.delete(url, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("removeAssetApi", error);
    throw error;
  }
}
export async function createWorkspaceApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + "/v1/workspaces/";
  const fields = {
    ...payload,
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
    console_error("createWorkspaceApi", error);
    throw error;
  }
}
export async function updateWorkspaceApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/workspaces/${payload.workspace_code}`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateWorkspaceApi", error);
    throw error;
  }
}
export async function assignUserWorkspaceApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/workspaces/assign/${payload.workspace_code}`;
  const fields = {
    user_code: payload.user_code,
    role: payload.role,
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
    console_error("assignUserWorkspaceApi", error);
    throw error;
  }
}

export async function deleteWorkspaceApi({ workspace }: { workspace: any }) {
  const url = generateBaseApiUrl() + `/v1/workspaces/`;

  try {
    const response = await axiosInstance.delete(url, {
      data: { ...workspace },
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("deleteWorkspaceApi", error);
    throw error;
  }
}

export async function doCreateQueueFacebookApi({
  workspaceCode,
  adAccountId,
  originalAdAccountId,
  fbCampaign,
  campaigns,
  dataConfig,
  creationType,
}: {
  workspaceCode: string;
  adAccountId: any;
  originalAdAccountId: any;
  fbCampaign: any;
  campaigns: any;
  dataConfig?: any;
  creationType: string;
}) {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/";
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    original_ad_account_id: originalAdAccountId,
    campaigns,
    fb_campaign: fbCampaign,
    data_config: dataConfig,
    creation_type: creationType,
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
    console_error("doCreateQueueFacebookApi", error);
    throw error;
  }
}
export async function doCreateQueueFacebookLogApi({
  workspaceCode,
  adAccountId,
  originalAdAccountId,
  fbCampaign,
  campaigns,
  payload,
  logType,
  dataConfig,
}: {
  workspaceCode: string;
  adAccountId: any;
  originalAdAccountId: any;
  fbCampaign?: any;
  campaigns?: any;
  payload?: any;
  logType: string;
  dataConfig?: any;
}) {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/log/";
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    original_ad_account_id: originalAdAccountId,
    campaigns,
    fb_campaign: fbCampaign,
    payload,
    log_type: logType,
    data_config: dataConfig,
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
    console_error("doCreateQueueFacebookLogApi", error);
    throw error;
  }
}
export async function doCreateQueueBulkFacebookApi({
  workspaceCode,
  adAccountId,
  type,
  action,
  payload,
}: {
  workspaceCode: string;
  adAccountId: string;
  type: string;
  action: string;
  payload: any;
}) {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/bulk/";
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    type,
    action,
    payload,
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
    console_error("doCreateQueueBulkFacebookApi", error);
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
    console_error("runFacebookQueueApi", error);
    throw error;
  }
}

export async function uploadFileApi({
  formData,
  onUploadProgress,
  cancelToken,
}: {
  formData: any;
  onUploadProgress?: any;
  cancelToken?: any;
}) {
  const url = generateBaseApiUrl() + "/v1/file/";

  try {
    const response = await axiosInstance.post(url, formData, {
      onUploadProgress,
      cancelToken,
      // Ensure the request is allowed to run long for big uploads
      timeout: 0, // 0 = no timeout
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });
    return response;
  } catch (error) {
    console_error("uploadFileApi", error);
    throw error;
  }
}

// V2 File Upload via S3 presigned URL
export async function getS3UploadUrlApi({
  fileName,
  fileType,
}: {
  fileName: string;
  fileType: string;
}) {
  const url = generateBaseApiUrl() + "/v2/file/s3";

  try {
    const response = await axiosInstance.post(url, { file_name: fileName, file_type: fileType });
    return response;
  } catch (error) {
    console_error("getS3UploadUrlApi", error);
    throw error;
  }
}

export async function registerFileV2Api({
  filePath,
}: {
  filePath: string;
}) {
  const url = generateBaseApiUrl() + "/v2/file/";

  try {
    const response = await axiosInstance.post(url, { file_path: filePath });
    return response;
  } catch (error) {
    console_error("registerFileV2Api", error);
    throw error;
  }
}

// Apps
export async function createAppApi({ app }: { app: any }) {
  const url = generateBaseApiUrl() + "/v1/apps/";
  const fields = {
    ...app,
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
    console_error("createAppApi", error);
    throw error;
  }
}
export async function updateAppApi({ app }: { app: any }) {
  const url = generateBaseApiUrl() + `/v1/apps/${app.app_code}`;
  const fields = {
    ...app,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateAppApi", error);
    throw error;
  }
}
export async function deleteAppApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/apps/`;

  try {
    const response = await axiosInstance.delete(url, {
      data: { ...payload },
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("deleteAppApi", error);
    throw error;
  }
}
export async function getListAppsByIdApi({
  // workspaceCode,
  page,
  search,
  from,
  to,
  limit,
}: {
  // workspaceCode: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/apps/`;

  const fields = {
    // workspace_code: workspaceCode,
    page,
    search,
    from,
    to,
    limit,
    order_by: "name",
    order_type: "asc",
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
    console_error("getListAppsByIdApi", error);
    throw error;
  }
}

// Pages
export async function createPageApi({ page }: { page: any }) {
  const url = generateBaseApiUrl() + "/v1/pages/";
  const fields = {
    ...page,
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
    console_error("createPageApi", error);
    throw error;
  }
}
export async function updatePageApi({ page }: { page: any }) {
  const url = generateBaseApiUrl() + `/v1/pages/${page.page_code}`;
  const fields = {
    ...page,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updatePageApi", error);
    throw error;
  }
}
export async function deletePageApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/pages/`;

  try {
    const response = await axiosInstance.delete(url, {
      data: { ...payload },
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("deletePageApi", error);
    throw error;
  }
}
export async function getListPagesByIdApi({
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
}) {
  const url = generateBaseApiUrl() + `/v1/pages/`;

  const fields = {
    page,
    search,
    from,
    to,
    limit,
    order_by: "name",
    order_type: "asc",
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
    console_error("getListPagesByIdApi", error);
    throw error;
  }
}

// AdAccount
export async function createAdAccountApi({ adAccount }: { adAccount: any }) {
  const url = generateBaseApiUrl() + "/v1/ad-accounts/";
  const fields = {
    ...adAccount,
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
    console_error("createAdAccountApi", error);
    throw error;
  }
}
export async function updateAdAccountApi({ adAccount }: { adAccount: any }) {
  const url = generateBaseApiUrl() + `/v1/ad-accounts/${adAccount.ad_account_code}`;
  const fields = {
    ...adAccount,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateAdAccountApi", error);
    throw error;
  }
}
export async function deleteAdAccountApi({ adAccount }: { adAccount: any }) {
  const url = generateBaseApiUrl() + `/v1/ad-accounts/${adAccount.ad_account_code}`;

  try {
    const response = await axiosInstance.delete(url, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("deleteAdAccountApi", error);
    throw error;
  }
}
export async function getListAdAccountsByIdApi({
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
}) {
  const url = generateBaseApiUrl() + `/v1/ad-accounts/`;

  const fields = {
    page,
    search,
    from,
    to,
    limit,
    order_by: "name",
    order_type: "asc",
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
    console_error("getListAdAccountsByIdApi", error);
    throw error;
  }
}

export async function getListActivitiesByIdApi({
  workspaceCode,
  adAccountId,
  page,
  appId,
  search,
  member,
  from,
  to,
  limit,
  gameId,
  type,
  idQueueGroup,
  orderBy = "created_time",
  orderType = "desc",
  showType = "",
}: {
  workspaceCode: string;
  adAccountId: string;
  page?: number;
  search?: string;
  member?: string;
  appId?: string;
  from?: string;
  to?: string;
  limit?: number;
  gameId?: string;
  type?: string;
  idQueueGroup?: number;
  orderBy?: string;
  orderType?: string;
  showType?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/activities/${workspaceCode}`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    member,
    appId,
    from,
    to,
    limit,
    game_id: gameId,
    id_queue_group: idQueueGroup,
    type,
    order_by: orderBy,
    order_type: orderType,
    show_type: showType,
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
    console_error("getListActivitiesByIdApi", error);
    throw error;
  }
}

export async function getTrackingSummaryApi({
  startDate,
  endDate,
  compareStartDate,
  compareEndDate,
  app,
  platform,
  country,
  deliveryStatus,
  campaignNamesContains,
  adAccountIds,
}: {
  startDate: string;
  endDate: string;
  compareStartDate: string;
  compareEndDate: string;
  app?: string;
  platform?: string;
  country?: string;
  deliveryStatus?: string;
  campaignNamesContains?: string[];
  adAccountIds?: string[];
}) {
  const url = generateBaseApiTrackingUrl() + `/tracking/fb-tracking/summary`;

  const fields = {
    start_date: startDate,
    end_date: endDate,
    compare_start_date: compareStartDate,
    compare_end_date: compareEndDate,
    app,
    platform,
    country,
    delivery_status: deliveryStatus,
    campaign_name_contains: campaignNamesContains?.join(","),
    ad_account_ids: adAccountIds?.join(","),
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
    console_error("getTrackingSummaryApi", error);
    throw error;
  }
}

export async function getTrackingCampaignsApi({
  startDate,
  endDate,
  app,
  platform,
  country,
  campaignNamesContains,
  deliveryStatus,
  campaignName,
  page = 1,
  pageSize = 20,
  sortBy = "campaign_name",
  sortOrder = "asc",
  entityTypes = [],
  adAccountIds,
}: {
  startDate: string;
  endDate: string;
  app?: string;
  platform?: string;
  country?: string;
  campaignNamesContains?: string[];
  deliveryStatus?: string;
  campaignName?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  entityTypes?: string[];
  adAccountIds?: string[];
}) {
  const url = generateBaseApiTrackingUrl() + `/tracking/fb-tracking/campaigns`;

  const fields = {
    start_date: startDate,
    end_date: endDate,
    app,
    platform,
    country,
    campaign_name_contains: campaignNamesContains?.join(","),
    delivery_status: deliveryStatus,
    campaign_name: campaignName,
    page,
    page_size: pageSize,
    sort_by: sortBy,
    sort_order: sortOrder,
    entity_types: entityTypes.join(","),
    ad_account_ids: adAccountIds?.join(","),
  };

  const query = qs.stringify(fields);
  console.log("getTrackingCampaignsApi", JSON.stringify(query));

  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console_error("getTrackingCampaignsApi", error);
    throw error;
  }
}

export async function getTrackingChartApi({
  startDate,
  endDate,
  metrics,
  campaignIds,
  granularity = "daily",
  app,
  platform,
  country,
  deliveryStatus,
  entityTypes,
  campaignNamesContains,
  adAccountIds,
}: {
  startDate: string;
  endDate: string;
  metrics: string; // Comma-separated list of metrics (max 3)
  campaignIds: string | undefined; // Comma-separated list of campaign names (max 3)
  granularity?: "daily" | "hourly"; // Default is "daily"
  app?: string;
  platform?: string;
  country?: string;
  deliveryStatus?: string;
  entityTypes?: string[];
  campaignNamesContains?: string[];
  adAccountIds?: string[];
}) {
  const url = generateBaseApiTrackingUrl() + `/tracking/fb-tracking/chart`;

  console.log("getTrackingChartApi", { entityTypes });

  const fields = {
    start_date: startDate,
    end_date: endDate,
    metrics,
    target_ids: campaignIds,
    granularity,
    app,
    platform,
    country,
    delivery_status: deliveryStatus,
    entity_types: Array.isArray(entityTypes) ? entityTypes.join(",") : "",
    campaign_name_contains: campaignNamesContains?.join(","),
    ad_account_ids: adAccountIds?.join(","),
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
    console_error("getTrackingChartApi", error);
    throw error;
  }
}

export async function getLogActivitiesApi({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) {
  const url = generateBaseApiTrackingUrl() + `/tracking/fb-tracking/log_activities`;

  console.log("getLogActivitiesApi");

  const fields = {
    start_date: startDate,
    end_date: endDate,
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
    console_error("getTrackingChartApi", error);
    throw error;
  }
}

export type AdsetListItem = {
  campaign_id: string;
  campaign_name: string;
  adset_id: string;
  adset_name: string;
};

export type AdsetListResponse = {
  items: AdsetListItem[];
  total_items: number;
};

type ListAdsetsParams = {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  app?: string | null;
  platform?: string | null;
  campaignNameContains?: string[]; // backend accepts list or string
  adsetNameContains?: string[];
  adNameContains?: string[];
  adAccountIds?: string[];
  page?: number; // pagination support
  pageSize?: number; // pagination support
};

// Fetch row headers (Campaign / Adset pairs)
export async function getAdsetHeadersApi(params: ListAdsetsParams) {
  const {
    startDate,
    endDate,
    app,
    platform,
    campaignNameContains,
    adsetNameContains,
    adNameContains,
    adAccountIds,
    page,
    pageSize,
  } = params;

  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/list-adsets`;

  const queryObj = {
    start_date: startDate,
    end_date: endDate,
    app: app || undefined,
    platform: platform || undefined,
    // match backend param names
    campaign_name_contains: campaignNameContains?.join(","),
    adset_name_contains: adsetNameContains?.join(","),
    ad_name_contains: adNameContains?.join(","),
    ad_account_ids: adAccountIds?.join(","),
    page: page || undefined,
    page_size: pageSize || undefined,
  };

  const query = qs.stringify(queryObj);

  try {
    const res = await axiosInstance.get<AdsetListResponse>(`${url}?${query}`, {
      headers: { "Content-Type": "application/json" },
    });
    return res.data; // { items, total_items }
  } catch (error) {
    console_error("getAdsetHeadersApi error:", error);
    throw error;
  }
}

export type CreativeHeaderItem = {
  creative_ids: string[];
  creative_name: string;
  ad_ids: string[];
  total_spend: number;
  ad_count: number;
  adset_count: number;
  campaign_count: number;
  preview_url?: string | null;
  meta_data?: string | null;
  project_id?: string | null;
  type?: "video" | "image" | null;
};

export type CreativeHeaderResponse = {
  items: CreativeHeaderItem[];
  total_items: number;
  page: number;
  page_size: number;
};

type ListCreativesParams = {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  page?: number; // default 1
  pageSize?: number; // default 20
  app?: string | null;
  platform?: string | null;
  campaignNameContains?: string[]; // optional
  adsetNameContains?: string[]; // optional
  adNameContains?: string[]; // optional
  adAccountIds?: string[];
};

export async function getCreativeHeadersApi(params: ListCreativesParams) {
  const {
    startDate,
    endDate,
    page = 1,
    pageSize = 20,
    app,
    platform,
    campaignNameContains,
    adsetNameContains,
    adNameContains,
    adAccountIds,
  } = params;

  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/list-creatives`;

  const query = qs.stringify({
    start_date: startDate,
    end_date: endDate,
    page,
    page_size: pageSize,
    app: app || undefined,
    platform: platform || undefined,
    campaign_name_contains: campaignNameContains?.join(","),
    adset_name_contains: adsetNameContains?.join(","),
    ad_name_contains: adNameContains?.join(","),
    ad_account_ids: adAccountIds?.join(","),
  });

  const res = await axiosInstance.get<CreativeHeaderResponse>(`${url}?${query}`, {
    headers: { "Content-Type": "application/json" },
  });

  return res.data;
}

// --- Matrix types ---
export type CreativeMatrixCell = {
  campaign_id: string;
  adset_id: string;
  ad_name: string;
  metrics: Record<string, number | null>;
};

export type AdNameHeaderItem = {
  ad_name: string[];
};

export type CreativeMatrixResponse = {
  rows: AdsetListItem[];
  adNames: AdNameHeaderItem[];
  cells: CreativeMatrixCell[];
};

type GetCreativeMatrixParams = {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  app?: string | null;
  platform?: string | null;
  adsetIds: string[];
  adNames: string[];
  adAccountIds?: string[];
};

function cleanStrArray(arr?: string[] | null): string[] | undefined {
  if (!arr) return undefined;
  const trimmed = arr.map((s) => (s ?? "").trim()).filter(Boolean);
  return trimmed.length ? trimmed : undefined;
}

function ensureNonEmpty(arr?: string[] | null, name = "items") {
  if (!arr || !arr.length) {
    throw new Error(`${name} must contain at least one item`);
  }
}

export async function getCreativeMatrixApi({
  startDate,
  endDate,
  app,
  platform,
  adsetIds,
  adNames,
  adAccountIds,
}: GetCreativeMatrixParams): Promise<CreativeMatrixResponse> {
  // validate required
  ensureNonEmpty(adsetIds, "adsetIds");
  // sanitize arrays
  const adset_ids = cleanStrArray(adsetIds) as string[]; // required
  const ad_names = cleanStrArray(adNames);
  const ad_account_ids = cleanStrArray(adAccountIds);

  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/matrix`;

  const body = {
    start_date: startDate,
    end_date: endDate,
    app: app || undefined,
    platform: platform || undefined,
    adset_ids, // send as array
    ...(ad_names ? { ad_names } : {}),
    ...(ad_account_ids ? { ad_account_ids } : {}),
  };

  try {
    const res = await axiosInstance.post<CreativeMatrixResponse>(url, body, {
      headers: { "Content-Type": "application/json" },
    });
    return res.data;
  } catch (error) {
    // keep your existing logging/handling strategy here
    console_error("getCreativeMatrixApi error:", error);
    throw error;
  }
}

export type AdIdsResponse = {
  ad_ids: string[];
};

// Add this new API function
export async function getAdIdsFromCreativesApi({
  creativeIds,
  campaignIds,
  adsetIds,
}: {
  creativeIds: string[];
  campaignIds?: string[];
  adsetIds?: string[];
}): Promise<AdIdsResponse> {
  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/ad-ids`;

  const queryObj = {
    creative_ids: creativeIds,
    campaign_ids: campaignIds,
    adset_ids: adsetIds,
  };

  const query = qs.stringify(queryObj, {
    arrayFormat: "repeat", // This will format arrays as repeated params
    skipNulls: true, // Skip null/undefined values
  });

  try {
    const response = await axiosInstance.get<AdIdsResponse>(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console_error("getAdIdsFromCreativesApi Error:", error.response?.data || error.message);
      throw new Error(error.response?.data?.detail || "Failed to get ad IDs");
    }
    throw error;
  }
}

export interface CreativeMetricValues {
  cpi: number | null;
  cpm: number | null;
  ctr: number | null;
  cti: number | null;
  spend: number | null;
  installs: number | null;
  impressions: number | null;
  clicks: number | null;
  cpc: number | null;
}

export type GetAdsetMetricsParams = {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  adsetIds: string[]; // at least 1
};

export async function getAdsetMetricsApi(params: GetAdsetMetricsParams) {
  const { startDate, endDate, adsetIds } = params;
  if (!adsetIds?.length) {
    throw new Error("adsetIds must contain at least one id");
  }

  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/adset-metrics`;

  const body = {
    start_date: startDate,
    end_date: endDate,
    adset_ids: adsetIds,
  };

  const res = await axiosInstance.post<Record<string, CreativeMetricValues>>(url, body, {
    headers: { "Content-Type": "application/json" },
  });

  return res.data;
}

export type GetCreativeMetricsParams = {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  adNames: string[]; // at least 1
  app?: string | null;
  platform?: string | null;
  campaignNameContains?: string[];
  adsetNameContains?: string[];
  adNameContains?: string[];
  adAccountIds?: string[];
};

export async function getCreativeMetricsApi(params: GetCreativeMetricsParams) {
  const {
    startDate,
    endDate,
    adNames,
    app,
    platform,
    campaignNameContains,
    adsetNameContains,
    adNameContains,
    adAccountIds,
  } = params;
  if (!adNames?.length) {
    throw new Error("adNames must contain at least one name");
  }

  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/creative-metrics`;

  const query = qs.stringify(
    {
      start_date: startDate,
      end_date: endDate,
      ad_names: adNames,
      app: app,
      platform: platform,
      campaign_name_contains: campaignNameContains,
      adset_name_contains: adsetNameContains,
      ad_name_contains: adNameContains,
      ad_account_ids: adAccountIds,
    },
    { arrayFormat: "repeat" }, // -> ?ad_names=1&ad_names=2
  );

  const res = await axiosInstance.get<Record<string, CreativeMetricValues>>(`${url}?${query}`, {
    headers: { "Content-Type": "application/json" },
  });

  return res.data;
}

type CpiAverageResponse = { cpi: number };

export async function getCreativeCpiAverageApi(params: ListAdsetsParams) {
  const {
    startDate,
    endDate,
    app,
    platform,
    campaignNameContains,
    adsetNameContains,
    adNameContains,
    adAccountIds,
  } = params;

  const url = generateBaseApiTrackingUrl() + `/tracking/creative-tracking/cpi-average`;

  const query = qs.stringify(
    {
      start_date: startDate,
      end_date: endDate,
      app,
      platform,
      campaign_name_contains: campaignNameContains,
      adset_name_contains: adsetNameContains,
      ad_name_contains: adNameContains,
      ad_account_ids: adAccountIds,
    },
    {
      arrayFormat: "repeat",
      skipNulls: true,
      filter: (_prefix, value) => (value === "" ? undefined : value),
    },
  );

  const res = await axiosInstance.get<CpiAverageResponse>(`${url}?${query}`);
  return res.data.cpi;
}

export async function getDetailCampaign({ campaignId }: { campaignId?: string }) {
  const url = generateBaseOptimizerUrl() + `/campaigns/${campaignId}`;

  try {
    const response = await axiosInstance.get(`${url}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console_error("getDetailCampaign", error);
    throw error;
  }
}

export async function getListCampaigns({
  workspaceCode,
  adAccountId,
  gameId,
  country,
  page,
  search,
  from,
  to,
  limit,
  ids,
  budgetStrategy,
  platform,
}: {
  workspaceCode: string;
  adAccountId: string;
  country?: string;
  gameId?: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
  ids?: string[];
  budgetStrategy?: string;
  platform?: string;
}) {
  const url = generateBaseOptimizerUrl() + `/campaigns/`;

  const fields = {
    ad_account_id: adAccountId,
    workspace_code: workspaceCode,
    game_id: gameId,
    country,
    page,
    search,
    from,
    to,
    limit,
    ids,
    budget_strategy: budgetStrategy,
    platform,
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
    console_error("getListCampaigns", error);
    throw error;
  }
}

export async function doActionQueueGroupApi({
  action,
  groupCode,
  workspaceCode,
  reason,
}: {
  action: string;
  groupCode: string;
  workspaceCode: string;
  reason?: string;
}) {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/group/";
  const fields = {
    action,
    reason,
    group_code: groupCode,
    workspace_code: workspaceCode,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateAssetApi", error);
    throw error;
  }
}

export async function doGroupQueueRetryFacebookApi({
  workspaceCode,
  idQueueGroup,
}: {
  workspaceCode: string;
  idQueueGroup: number;
}) {
  const url = generateBaseApiUrl() + "/v1/queue/facebook/group/retry/";
  const fields = {
    id_queue_group: idQueueGroup,
    workspace_code: workspaceCode,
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
    console_error("updateAssetApi", error);
    throw error;
  }
}

export async function enableSystemApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/admin/enable-system`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateUserApi", error);
    throw error;
  }
}

export async function updateLimitsApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/admin/update-limits`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateUserApi", error);
    throw error;
  }
}
export async function updatePromptsApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/admin/update-prompts`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateUserApi", error);
    throw error;
  }
}

export async function getCheckAppPageApi({
  workspaceCode,
  adAccountId,
  type,
  id,
}: {
  workspaceCode: string;
  adAccountId: string;
  type: string;
  id: string;
}) {
  const url =
    generateBaseApiUrl() + `/v1/facebook/check/${type}/${workspaceCode}/${adAccountId}/${id}`;

  try {
    const response = await axiosInstance.get(`${url}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = response.data;

    return data;
  } catch (error) {
    console_error("getCheckAppPageApi", error);
    throw error;
  }
}

export async function doAIMachineGenerateApi({
  action,
  workspaceCode,
  adAccountId,
  images,
  imagesIdentity,
  instruction,
  customPrompt,
  options,
  ratio,
  expanded = false,
  gameId,
}: {
  action: string;
  workspaceCode: string;
  adAccountId: string;
  instruction: string;
  images?: string[];
  imagesIdentity?: string[];
  customPrompt?: string;
  ratio?: string;
  options?: any;
  expanded?: boolean;
  gameId?: string;
}) {
  const url = generateBaseApiUrl() + "/v1/machine/generate";
  const fields = {
    action,
    ad_id: adAccountId,
    workspace_code: workspaceCode,
    images,
    images_identity: imagesIdentity,
    instruction,
    custom_prompt: customPrompt,
    options,
    ratio,
    expanded,
    game_id: gameId,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}
export async function doAIMachineGenerateTextApi({
  action,
  workspaceCode,
  assetCode,
  customPrompt,
  options,
}: {
  action: string;
  workspaceCode: string;
  assetCode: string;
  customPrompt?: string;
  options?: any;
}) {
  const url = generateBaseApiUrl() + "/v1/machine/generate-text";
  const fields = {
    action,
    workspace_code: workspaceCode,
    asset_code: assetCode,
    custom_prompt: customPrompt,
    options,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}

export async function doAIMachineGenerateIdeaTreeApi({
  workspaceCode,
  adAccountId,
  treeDepth,
  introduction,
  interest,
  location,
  customPrompt,
  images,
  options,
}: {
  workspaceCode: string;
  adAccountId: string;
  treeDepth: number;
  introduction: string;
  interest: string;
  location: string;
  customPrompt: string;
  images: string[];
  options: any;
}) {
  const url = generateBaseApiUrl() + "/v1/machine/generate-idea-tree";
  const fields = {
    ad_id: adAccountId,
    workspace_code: workspaceCode,
    tree_depth: treeDepth,
    introduction,
    interest,
    location,
    custom_prompt: customPrompt,
    options,
    images,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}
export async function doAIMachineGenerateBrainstormApi({
  workspaceCode,
  adAccountId,
  treeDepth,
  introduction,
  interest,
  location,
  customPrompt,
  images,
  options,
}: {
  workspaceCode: string;
  adAccountId: string;
  treeDepth: number;
  introduction: string;
  interest: string;
  location: string;
  customPrompt: string;
  images: string[];
  options: any;
}) {
  const url = generateBaseApiUrl() + "/v1/machine/generate-brainstorm-tree";
  const fields = {
    ad_id: adAccountId,
    workspace_code: workspaceCode,
    tree_depth: treeDepth,
    introduction,
    interest,
    location,
    custom_prompt: customPrompt,
    options,
    images,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}
export async function doAIMachineGenerateIdeaApi({
  customPrompt,
  images,
  options,
}: {
  customPrompt: string;
  images: string[];
  options: any;
}) {
  const url = generateBaseApiUrl() + "/v1/machine/generate-idea";
  const fields = {
    custom_prompt: customPrompt,
    options,
    images,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}
export async function doAIMachineGenerateFBCampaignApi({
  workspaceCode,
  adAccountId,
  templateName,
  country,
  gameId,
  appCode,
  pageCode,
  dailyBudget,
  assetCodes,
  creatorMode,
  introduction,
  savedAudiences,
  totalCampaigns,
  options,
}: {
  workspaceCode: string;
  adAccountId: string;
  templateName: string;
  country: string;
  gameId: string;
  appCode: string;
  pageCode: string;
  dailyBudget: number;
  assetCodes: string[];
  creatorMode: string;
  introduction: string;
  savedAudiences: any[];
  totalCampaigns: number;
  options: any;
}) {
  const url = generateBaseApiUrl() + "/v1/machine/generate-fb-campaigns";
  const fields = {
    ad_id: adAccountId,
    workspace_code: workspaceCode,
    template_name: templateName,
    country,
    game_id: gameId,
    app_code: appCode,
    page_code: pageCode,
    daily_budget: dailyBudget,
    asset_codes: assetCodes,
    creator_mode: creatorMode,
    saved_audiences: savedAudiences,
    total_campaigns: totalCampaigns,
    introduction,
    options,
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
    console_error("doSyncCampaignApi", error);
    throw error;
  }
}

// Session

export async function createSessionApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + "/v1/sessions/";
  const fields = {
    ...payload,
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
    console_error("createSessionApi", error);
    throw error;
  }
}
export async function updateSessionApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/sessions/${payload.session_code}`;
  const fields = {
    ...payload,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateSessionApi", error);
    throw error;
  }
}
export async function copySessionApi({ session_code }: { session_code: string }) {
  const url = generateBaseApiUrl() + `/v1/sessions/copy/${session_code}`;
  const fields = {};

  try {
    const response = await axiosInstance.post(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("createSessionApi", error);
    throw error;
  }
}
export async function deleteSessionApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/sessions/`;

  try {
    const response = await axiosInstance.delete(url, {
      data: { ...payload },
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("deleteSessionApi", error);
    throw error;
  }
}
export async function deleteSessionGalleryApi({ payload }: { payload: any }) {
  const url = generateBaseApiUrl() + `/v1/sessions/gallery`;

  try {
    const response = await axiosInstance.delete(url, {
      data: { ...payload },
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("deleteSessionApi", error);
    throw error;
  }
}
export async function getListSessionsByIdApi({
  workspaceCode,
  page,
  search,
  from,
  to,
  limit,
}: {
  workspaceCode: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/sessions/`;

  const fields = {
    workspace_code: workspaceCode,
    page,
    search,
    from,
    to,
    limit,
    order_by: "session_title",
    order_type: "asc",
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
    console_error("getListSessionsByIdApi", error);
    throw error;
  }
}
export async function getSessionApi({ session_code }: { session_code: string }) {
  const url = generateBaseApiUrl() + `/v1/sessions/${session_code}`;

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
    console_error("getListSessionsByIdApi", error);
    throw error;
  }
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export async function exportQueueApi() {
  const url = generateBaseApiUrl() + `/v1/export/queue?access_token=${getAuthToken()}`;

  const fields = {};
  const query = qs.stringify(fields);

  try {
    const downloadUrl = `${url}?${query}`;
    const newWindow = window.open(downloadUrl, "_blank");

    // Close the window after a short delay to allow download to start
    if (newWindow) {
      setTimeout(() => {
        newWindow.close();
      }, 2000);
    }

    return { result: "success" };
  } catch (error) {
    console_error("exportQueueApi", error);
    throw error;
  }
}

export async function getListGamesByIdApi({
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
}) {
  const url = generateBaseApiUrl() + `/v1/games/`;

  const fields = {
    page,
    search,
    from,
    to,
    limit,
    order_by: "name",
    order_type: "asc",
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
    console_error("getListGamesByIdApi", error);
    throw error;
  }
}

export async function updateGameApi({ game }: { game: any }) {
  const url = generateBaseApiUrl() + `/v1/games/${game.appNameID}`;
  const fields = {
    ...game,
  };

  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console_error("updateGameApi", error);
    throw error;
  }
}

export async function getGameApi({ game_id }: { game_id: string }) {
  const url = generateBaseApiUrl() + `/v1/games/${game_id}`;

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
    console_error("getListSessionsByIdApi", error);
    throw error;
  }
}

// Lake API
export async function getLakeFoldersApi(params: { adAccountId: string }) {
  const url = generateBaseApiUrl() + "/v1/lake/folders";
  try {
    const response = await axiosInstance.get(url, { params });
    return response.data;
  } catch (error) {
    console_error("getLakeFoldersApi error:", error);
    throw error;
  }
}

export async function getLakeAssetsApi(params: {
  adAccountId: string;
  folderId?: string;
  page?: number;
  limit?: number;
  q?: string;
}) {
  const url = generateBaseApiUrl() + "/v1/lake/assets";
  try {
    const response = await axiosInstance.get(url, { params });
    return response.data;
  } catch (error) {
    console_error("getLakeAssetsApi error:", error);
    throw error;
  }
}

export async function syncLakeAssetApi(payload: {
  lake_id: string;
  downloadUrl: string;
  workspace_code: string;
  ad_account_id: string;
  asset_name: string;
}) {
  const url = generateBaseApiUrl() + "/v1/lake/sync";
  try {
    const response = await axiosInstance.post(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("syncLakeAssetApi error:", error);
    throw error;
  }
}

// PRD-12 — Admin v2 Principles (2-person approval workflow)
// Endpoints documented at p25003_the_creator_api/docs/bruno-admin-v2/admin-v2/principles/

export async function listPrinciplesApi(params: {
  domain?: string;
  q?: string;
}) {
  const url = generateBaseApiTrackingUrl() + "/admin/v2/principles";
  try {
    const response = await axiosInstance.get(url, { params });
    return response.data;
  } catch (error) {
    console_error("listPrinciplesApi error:", error);
    throw error;
  }
}

export async function getPrincipleApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}`;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getPrincipleApi error:", error);
    throw error;
  }
}

export async function createPrincipleApi(payload: {
  principle_text: string;
  domain: string;
  caveat_inline?: string | null;
}) {
  const url = generateBaseApiTrackingUrl() + "/admin/v2/principles";
  try {
    const response = await axiosInstance.post(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("createPrincipleApi error:", error);
    throw error;
  }
}

export async function updatePrincipleApi(
  id: string,
  payload: {
    principle_text: string;
    domain: string;
    caveat_inline?: string | null;
  },
) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}`;
  try {
    const response = await axiosInstance.put(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("updatePrincipleApi error:", error);
    throw error;
  }
}

export async function approvePrincipleApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}/approve`;
  try {
    const response = await axiosInstance.post(url, {}, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("approvePrincipleApi error:", error);
    throw error;
  }
}

export async function rejectPrincipleApi(id: string, reason: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}/reject`;
  try {
    const response = await axiosInstance.post(url, { reason }, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("rejectPrincipleApi error:", error);
    throw error;
  }
}

export async function requestChangesPrincipleApi(id: string, comment: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}/request-changes`;
  try {
    const response = await axiosInstance.post(url, { comment }, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("requestChangesPrincipleApi error:", error);
    throw error;
  }
}

export async function archivePrincipleApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}`;
  try {
    const response = await axiosInstance.delete(url);
    return response.data;
  } catch (error) {
    console_error("archivePrincipleApi error:", error);
    throw error;
  }
}

export async function restorePrincipleApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}/restore`;
  try {
    const response = await axiosInstance.post(url, {}, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("restorePrincipleApi error:", error);
    throw error;
  }
}

export async function getPrincipleHistoryApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/principles/${id}/history`;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getPrincipleHistoryApi error:", error);
    throw error;
  }
}

// PRD-12 §5.5 — Admin v2 Apps catalog (UA Lead/PM target apps governance)
// BE: src/api/routes/admin_v2/apps.py — 5 endpoints, write gated admin role.

export async function listAppsV2Api() {
  const url = generateBaseApiTrackingUrl() + "/admin/v2/apps";
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("listAppsV2Api error:", error);
    throw error;
  }
}

export async function getAppV2Api(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/apps/${id}`;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getAppV2Api error:", error);
    throw error;
  }
}

export async function createAppV2Api(payload: {
  appName: string;
  genre?: string | null;
  target_markets: string[];
  current_ltv_d30?: number | null;
  ltv_currency: string;
}) {
  const url = generateBaseApiTrackingUrl() + "/admin/v2/apps";
  try {
    const response = await axiosInstance.post(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("createAppV2Api error:", error);
    throw error;
  }
}

export async function updateAppV2Api(
  id: string,
  payload: {
    genre?: string | null;
    target_markets: string[];
    current_ltv_d30?: number | null;
    ltv_currency: string;
  },
) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/apps/${id}`;
  try {
    const response = await axiosInstance.put(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("updateAppV2Api error:", error);
    throw error;
  }
}

export async function archiveAppV2Api(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/apps/${id}`;
  try {
    const response = await axiosInstance.delete(url);
    return response.data;
  } catch (error) {
    console_error("archiveAppV2Api error:", error);
    throw error;
  }
}

export async function getAppV2HistoryApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/apps/${id}/history`;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getAppV2HistoryApi error:", error);
    throw error;
  }
}

// PRD-12 §5.5 — Admin v2 Metrics catalog (Data Lead governance)
// BE: src/api/routes/admin_v2/metrics.py — 5 endpoints, write gated admin role.

export async function listMetricsApi() {
  const url = generateBaseApiTrackingUrl() + "/admin/v2/metrics";
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("listMetricsApi error:", error);
    throw error;
  }
}

export async function getMetricApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/metrics/${id}`;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getMetricApi error:", error);
    throw error;
  }
}

export async function createMetricApi(payload: {
  metric_key: string;
  definition: string;
  caveats?: string | null;
  attribution_source: string;
  unit: string;
  mcp_binding?: string | null;
}) {
  const url = generateBaseApiTrackingUrl() + "/admin/v2/metrics";
  try {
    const response = await axiosInstance.post(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("createMetricApi error:", error);
    throw error;
  }
}

export async function updateMetricApi(
  id: string,
  payload: {
    definition: string;
    caveats?: string | null;
    attribution_source: string;
    unit: string;
    mcp_binding?: string | null;
  },
) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/metrics/${id}`;
  try {
    const response = await axiosInstance.put(url, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("updateMetricApi error:", error);
    throw error;
  }
}

export async function deleteMetricApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/metrics/${id}`;
  try {
    const response = await axiosInstance.delete(url);
    return { result: "success", status: response.status };
  } catch (error) {
    console_error("deleteMetricApi error:", error);
    throw error;
  }
}

export async function getMetricHistoryApi(id: string) {
  const url = generateBaseApiTrackingUrl() + `/admin/v2/metrics/${id}/history`;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getMetricHistoryApi error:", error);
    throw error;
  }
}

export async function getClaudeDesktopConfigApi() {
  const url = generateBaseApiTrackingUrl() + "/integrations/claude-desktop/config";
  try {
    const response = await axiosInstance.get(url, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console_error("getClaudeDesktopConfigApi error:", error);
    throw error;
  }
}

// Knowledge Wiki — Agent V2 MCP tools catalog (analysis + metric).
// BE contract draft in docs/be-contracts/mcp-tools-wiki.md. Until BE ships,
// the hook short-circuits to the fixture via NEXT_PUBLIC_MCP_TOOLS_MOCK=1.

export async function listMcpToolsApi(group?: string) {
  const base = generateBaseApiTrackingUrl() + "/api/v2/agent/mcp-tools";
  const url = group ? `${base}?group=${encodeURIComponent(group)}` : base;
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("listMcpToolsApi error:", error);
    throw error;
  }
}
