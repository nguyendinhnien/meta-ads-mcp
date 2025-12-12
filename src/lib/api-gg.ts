import { generateBaseApiUrl } from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import qs from "qs";
import { GoogleCampaignData } from "./types-gg";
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

export async function getListGGImagesApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  tags,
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
  tags?: string[];
  limit?: number;
  aspectRatio?: string;
  inIds?: string[];
  gameId?: string;
  author?: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/library/images`;

  console.log("tags:", tags);
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    tags: tags?.join(",") ?? "",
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

export async function getListGGYoutubeVideoAssetsApi({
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

export async function getListGGYoutubeVideosApi({
  workspaceCode,
  adAccountId,
  page,
  search,
  limit,
  inIds,
  gameId,
  author,
  tags,
}: {
  workspaceCode: string;
  adAccountId?: string;
  page?: number;
  search?: string;
  limit?: number;
  inIds?: string[];
  gameId?: string;
  author?: string;
  tags?: string[];
}) {
  const url = generateBaseApiUrl() + `/v1/gg/library/youtube-videos`;
  
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    page,
    search,
    limit,
    in: inIds?.join(",") ?? "",
    game_id: gameId,
    author,
    tags: tags?.join(",") ?? "",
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

export async function uploadGGVideoApi(workspaceCode: string, adAccountId: string, game: string, tags: string[], file: File) {
  const url = generateBaseApiUrl() + `/v1/gg/library/youtube-videos`;
  
  const formData = new FormData();
  formData.append('video', file);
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
    console.error("uploadGGVideoApi Error:", error);
    throw error;
  }
}

export async function updateGGImageApi(assetId: string, tags: string[], shared?: number, status?: string) {
  const url = generateBaseApiUrl() + `/v1/gg/library/images/${assetId}`;
  const fields: any = {
    tags,
  };
  if (shared !== undefined) {
    fields.shared = shared;
  }
  if (status !== undefined) {
    fields.status = status;
  }
  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("updateGGImageApi Error:", error);
    throw error;
  }
}

export async function updateGGVideoApi(assetId: string, tags: string[], shared?: number, status?: string) {
  const url = generateBaseApiUrl() + `/v1/gg/library/youtube-videos/${assetId}`;
  const fields: any = {
    tags,
  };
  if (shared !== undefined) {
    fields.shared = shared;
  }
  if (status !== undefined) {
    fields.status = status;
  }
  try {
    const response = await axiosInstance.put(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("updateGGVideoApi Error:", error);
    throw error;
  }
}

export async function cloneGGImageApi(workspaceCode: string, adAccountId: string, imageId: string) {
  const url = generateBaseApiUrl() + `/v1/gg/library/images/${imageId}/clone`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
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
    console.error("cloneGGImageApi Error:", error);
    throw error;
  }
}

export async function cloneGGVideoApi(workspaceCode: string, adAccountId: string, videoId: string) {
  const url = generateBaseApiUrl() + `/v1/gg/library/youtube-videos/${videoId}/clone`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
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
    console.error("cloneGGVideoApi Error:", error);
    throw error;
  }
}

export async function syncGGVideoApi({ workspaceCode, adAccountId, videoId }: { workspaceCode: string; adAccountId: string; videoId: string }) {
  const url = generateBaseApiUrl() + `/v1/gg/library/youtube-videos/${videoId}/sync`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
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
    console.error("syncGGVideoApi Error:", error);
    throw error;
  }
}

export async function updateGGCampaignApi(workspaceCode: string, adAccountId: string, data: { [key: string]: GoogleCampaignData[] | any[] }) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;
  const fields: any = {};
  fields.workspace_code = workspaceCode;
  fields.ad_account_id = adAccountId;
  fields.payload = convertKeysToSnakeCase(data);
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

export async function createGGCampaignApi(workspaceCode: string, adAccountId: string, data: { [key: string]: GoogleCampaignData[] }) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;
  const fields: any = {};
  fields.workspace_code = workspaceCode;
  fields.ad_account_id = adAccountId;
  fields.payload = convertKeysToSnakeCase(data);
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
  status,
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
  status?: string;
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
    console.error("getListGGCampaignsApi Error:", error);
    throw error;
  }
}

export async function viewGGQueueApi({
  workspaceCode,
  adAccountId,
  jobId,
}: {
  workspaceCode: string;
  adAccountId?: string;
  jobId: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/queue/${jobId}`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
  };
  const query = qs.stringify(fields);
  try {
    const response = await axiosInstance.get(url, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("viewGGQueueApi Error:", error);
    throw error;
  }
}

export async function retryGGQueueApi({
  workspaceCode,
  adAccountId,
  jobId,
}: {
  workspaceCode: string;
  adAccountId?: string;
  jobId: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/queue/${jobId}/retry`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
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
    console.error("retryGGQueueApi Error:", error);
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

export async function translateContentApi({
  workspaceCode,
  adAccountId,
  content,
  language,
}: {
  workspaceCode: string;
  adAccountId?: string;
  content: string;
  language: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/assets/text-translation`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    content,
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
    console.error("translateContentApi Error:", error);
    throw error;
  }
}

export async function validateGGCampaignNameApi({
  workspaceCode,
  adAccountId,
  campaignName,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignName: string;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns/validate-name`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    campaign_name: campaignName,
  };
  const query = qs.stringify(fields);
  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: { "Content-Type": "application/json" },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("validateGGCampaignNameApi Error:", error);
    throw error;
  }
}

export async function getListGGCampaignBudgetBiddingHistoryApi({
  workspaceCode,
  adAccountId,
  campaignId,
  limit,
}: {
  workspaceCode: string;
  adAccountId: string;
  campaignId: string;
  limit?: number;
}) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns/budget-bidding-history`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    campaign_id: campaignId,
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
    console.error("getListGGCampaignBudgetBiddingHistoryApi Error:", error);
    throw error;
  }
}

export async function getListGGMediaTagsApi({ workspaceCode, adAccountId, type, search }: { workspaceCode: string, adAccountId: string, type: 'image' | 'video', search?: string }) {
  const url = generateBaseApiUrl() + `/v1/gg/library/tags`;
  const fields = {
    workspace_code: workspaceCode,
    ad_account_id: adAccountId,
    type,
    search,
  };
  const query = qs.stringify(fields);
  try {
    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: { "Content-Type": "application/json" },
    });
    const data = response.data;
    return data;
  } catch (error) {
    console.error("getListGGMediaTagsApi Error:", error);
    throw error;
  }
}