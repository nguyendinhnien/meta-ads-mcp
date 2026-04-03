import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";
import type {
  AgentUsageLeaderboardUser,
  AgentUsageSession,
  AgentUsageTool,
  AgentUsageTrend,
  PageResponse,
} from "../types/agent-usage-types";

const generateBaseAgentUsageUrl = () => {
  return `${generateBaseApiTrackingUrl()}/agent/usage`;
};

export async function fetchAgentUsageTrends(
  startDate: string,
  endDate: string,
  granularity: "day" | "week" | "month" = "day",
): Promise<AgentUsageTrend[]> {
  const url = generateBaseAgentUsageUrl() + "/trends";
  try {
    const response = await axiosInstance.get(url, {
      params: {
        start_date: startDate,
        end_date: endDate,
        granularity,
      },
    });
    return response.data;
  } catch (error) {
    console.error("fetchTrends Error:", error);
    throw error;
  }
}

export async function fetchAgentUsageLeaderboard(
  startDate: string,
  endDate: string,
  sortBy: "cost" | "tokens" | "requests" = "cost",
  limit?: number,
): Promise<AgentUsageLeaderboardUser[]> {
  const url = generateBaseAgentUsageUrl() + "/leaderboard";
  try {
    const response = await axiosInstance.get(url, {
      params: {
        start_date: startDate,
        end_date: endDate,
        sort_by: sortBy,
        limit: limit ?? undefined,
      },
    });
    return response.data;
  } catch (error) {
    console.error("fetchLeaderboard Error:", error);
    throw error;
  }
}

export async function fetchAgentUsageUserSessions(
  username: string,
  startDate: string,
  endDate: string,
  page: number = 1,
  pageSize: number = 5,
): Promise<PageResponse<AgentUsageSession>> {
  const url = generateBaseAgentUsageUrl() + `/users/${encodeURIComponent(username)}`;
  try {
    const response = await axiosInstance.get(url, {
      params: {
        start_date: startDate,
        end_date: endDate,
        page,
        page_size: pageSize,
      },
    });
    return response.data;
  } catch (error) {
    console.error("fetchUserSessions Error:", error);
    throw error;
  }
}

export async function fetchAgentUsageTools(
  startDate: string,
  endDate: string,
): Promise<AgentUsageTool[]> {
  const url = generateBaseAgentUsageUrl() + "/tools";
  try {
    const response = await axiosInstance.get(url, {
      params: {
        start_date: startDate,
        end_date: endDate,
      },
    });
    return response.data;
  } catch (error) {
    console.error("fetchTools Error:", error);
    throw error;
  }
}
