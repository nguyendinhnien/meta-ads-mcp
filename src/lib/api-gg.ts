import { generateBaseApiUrl, generateBaseOptimizerUrl } from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import axios from "axios";
import qs from "qs";

export async function updateGGCampaignApi({
  resourceName,
  fullCampaignName,
  packageName,
  dailyBudget,
  targetCPA,
  status,
  locations,
  languages,
}: {
  resourceName: string;
  fullCampaignName: string;
  packageName: string;
  dailyBudget: number;
  targetCPA: number;
  status: string;
  locations: { [key: string]: string[] };
  languages: { [key: string]: string[] };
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

export async function createGGCampaignApi({
  fullCampaignName,
  packageName,
  dailyBudget,
  targetCPA,
  // status,
  locations,
  languages,
}: {
  fullCampaignName: string;
  packageName: string;
  dailyBudget: number;
  targetCPA: number;
  // status: string;
  locations: { [key: string]: string[] };
  languages: { [key: string]: string[] };
}) {
  const url = generateBaseApiUrl() + `/v1/gg/campaigns`;
  
  const fields = {
    name: fullCampaignName,
    budget: dailyBudget,
    target_cpa: targetCPA,
    app_id: packageName,
    // status: status,
    locations,
    languages,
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