import { generateBaseApiUrl } from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import qs from "qs";
import { GoogleAdGroupData, CampaignGeneralData, GoogleCampaignData } from "./types-gg";
import { convertKeysToSnakeCase } from "./utils";

export async function getListGGImageAssetsApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  limit,
  inIds,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  limit?: number;
  inIds?: string[];
}) {
  const url = generateBaseApiUrl() + `/v1/gg/assets/images`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    limit,
    in: inIds?.join(",") ?? "",
  };
  try {
    const query = qs.stringify(fields);
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console.error("getListGGImageAssetsApi Error:", error);
    throw error;
  }
}

export async function uploadGGImageApi(workspaceCode: string, adAccountId: string, game: string, tags: string[], file: File) {
  const url = generateBaseApiUrl() + `/v1/gg/library/images`;
  
  const formData = new FormData();
  formData.append('image', file);
  formData.append('workspace_code', workspaceCode);
  formData.append('ad_account_id', adAccountId);
  formData.append('asset_name', file.name);
  formData.append('game_id', game);
  formData.append('tags', tags.join(','));
  try {
    const response = await axiosInstance.post(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("uploadGGImageApi Error:", error);
    throw error;
  }
}

export async function uploadGGVideoApi(workspaceCode: string, adAccountId: string, file: File) {
  const url = generateBaseApiUrl() + `/v1/gg/assets/youtube-videos`;
  
  const formData = new FormData();
  formData.append('video', file);
  formData.append('workspace_code', workspaceCode);
  formData.append('ad_account_id', adAccountId);
  formData.append('asset_name', file.name);

  try {
    const response = await axiosInstance.post(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("uploadGGVideoApi Error:", error);
    throw error;
  }
}

export async function updateGGCampaignApi(data: { [key: string]: GoogleCampaignData[] | any[] }) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;
  const fields = convertKeysToSnakeCase(data);
  console.log(fields);
  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("updateGGCampaignApi Error:", error);
    throw error;
  }
}


export async function updateGGCampaignApi2({
  resourceName,
  fullCampaignName,
  packageName,
  dailyBudget,
  targetCPA,
  status,
  locations,
  languages,
  adGroups,
}: {
  resourceName: string;
  fullCampaignName: string;
  packageName: string;
  dailyBudget: number;
  targetCPA: number;
  status: string;
  locations: { [key: string]: string[] };
  languages: { [key: string]: string[] };
  adGroups: GoogleAdGroupData[];
}) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;

  const intStatus = status == "PAUSED" ? 3 : 2;
  const fields = {
    resource_name: resourceName,
    name: fullCampaignName,
    budget: dailyBudget,
    target_cpa: targetCPA,
    app_id: packageName,
    status: intStatus,
    locations,
    languages,
    ad_groups: adGroups.map(adGroup => ({
      ...adGroup,
      status: adGroup.status === "PAUSED" ? 3 : 2,
    })),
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
    console.error("updateGGCampaignApi Error:", error);
    throw error;
  }
}

export async function createGGCampaignApi(data: { [key: string]: GoogleCampaignData[] }) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;
  const fields = convertKeysToSnakeCase(data);
  console.log(fields);
  try {
    const response = await axiosInstance.post(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console.error("createGGCampaignApi Error:", error);
    throw error;
  }
}

export async function createGGCampaignApi2(generalInfo: CampaignGeneralData, listAdGroupsInfo: GoogleAdGroupData[]) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;
  
  const fields = {
    name: generalInfo.fullCampaignName,
    budget: generalInfo.dailyBudget,
    target_cpa: generalInfo.targetCPA,
    app_id: generalInfo.packageName,
    // status: status,
    locations: generalInfo.locations,
    languages: generalInfo.languages,
    ad_groups: listAdGroupsInfo,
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
    console.error("createGGCampaignApi Error:", error);
    throw error;
  }
};

export async function getListGGCampaignsApi({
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
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;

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
    console.error("getListGGCampaignsApi Error:", error);
    throw error;
  }
}

export async function updateGGConstantsApi() {
  const url = generateBaseApiUrl() + `/v1/gg/constants`;
  
  try {
    const response = await axiosInstance.get(url, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;

    return data;
  } catch (error) {
    console.error("updateGGConstantsApi Error:", error);
    throw error;
  }
}

export async function getListGGImagesApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  limit,
  aspectRatio,
  inIds,
  gameId,
  author,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  limit?: number;
  aspectRatio?: string;
  inIds?: string[];
  gameId?: string;
  author?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/library/images`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    limit,
    aspect_ratio: aspectRatio,
    in: inIds?.join(",") ?? "",
    game_id: gameId,
    author,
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
    console.error("getListGGImagesApi Error:", error);
    throw error;
  }
}

export async function getListGGYoutubeVideosApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  limit,
  inIds,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  limit?: number;
  inIds?: string[];
}) {
  const url = generateBaseApiUrl() + `/v1/gg/assets/youtube-videos`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    limit,
    in: inIds?.join(",") ?? "",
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
    console.error("getListGGYoutubeVideosApi Error:", error);
    throw error;
  }
}

export async function getListGGQueueApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  from,
  to,
  status,
  limit,
  action,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
  limit?: number;
  action?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/queue`;

  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    from,
    to,
    status,
    limit,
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
    console.error("getListGGQueueApi Error:", error);
    throw error;
  }
}

export async function generateContentApi({
  workspaceCode,
  adAccountId,
  contentType,
  prompt,
  language,
}: {
  workspaceCode: string;
  adAccountId?: string;
  contentType: string;
  prompt: string;
  language?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/assets/text-generation`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    content_type: contentType,
    prompt,
    language,
  };
  const query = qs.stringify(fields);
  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: { "Content-Type": "application/json" },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("generateContentApi Error:", error);
    throw error;
  }
}

export async function getListGGAdGroupsApi({
  workspaceCode,
  adAccountId,
  campaignId,
  page,
  limit,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignId: string;
  page?: number;
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/ad-groups`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    campaign_id: campaignId,
    page,
    limit,
  };
  const query = qs.stringify(fields);
  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: { "Content-Type": "application/json" },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("getListGGAdGroupsApi Error:", error);
    throw error;
  }
}

export async function getListGGAdAssetsApi({
  workspaceCode,
  adAccountId,
  campaignId,
  adGroupId,
  page,
  limit,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignId: string;
  adGroupId: string;
  page?: number;
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/ad-assets`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    campaign_id: campaignId,
    ad_group_id: adGroupId,
    page,
    limit,
  };
  const query = qs.stringify(fields);
  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: { "Content-Type": "application/json" },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("getListGGAdAssetsApi Error:", error);
    throw error;
  }
}