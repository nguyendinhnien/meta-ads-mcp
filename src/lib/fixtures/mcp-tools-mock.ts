// Fixture used while BE has not shipped GET /api/v2/agent/mcp-tools yet.
// Activated by NEXT_PUBLIC_MCP_TOOLS_MOCK=1. Tool names + descriptions
// reflect the agent v2 catalog known at 2026-05-09; replace with live data
// once the endpoint is live and unset the env var.

import type { McpTool } from "@/lib/types/mcp-tool";

export const MCP_TOOLS_FIXTURE: McpTool[] = [
  {
    name: "mcp__analysis__rank_creatives",
    description:
      "Xếp hạng creatives theo CPI / CTR / install volume trong khoảng thời gian truyền vào, kèm gợi ý pause / scale.",
    group: "analysis",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["adAccountId", "windowDays"],
      properties: {
        adAccountId: { type: "string", description: "ID ad account FB/TikTok." },
        windowDays: {
          type: "integer",
          description: "Số ngày lookback (1..30).",
          default: 7,
        },
        topN: {
          type: "integer",
          description: "Số creatives trả về (mặc định 10).",
          default: 10,
        },
      },
    },
  },
  {
    name: "mcp__analysis__diagnose_underperforming_adset",
    description:
      "Phân tích nguyên nhân ad set đang chậm: target audience, bid, creative fatigue, hay budget pacing.",
    group: "analysis",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["adsetId"],
      properties: {
        adsetId: { type: "string", description: "ID ad set cần chẩn đoán." },
        compareTo: {
          type: "string",
          description: "ID ad set baseline để đối chiếu (tùy chọn).",
        },
      },
    },
  },
  {
    name: "mcp__analysis__detect_audience_overlap",
    description:
      "Phát hiện audience overlap giữa các ad set đang chạy cùng campaign, cảnh báo cannibalization.",
    group: "analysis",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["campaignId"],
      properties: {
        campaignId: { type: "string", description: "ID campaign." },
        threshold: {
          type: "number",
          description: "Ngưỡng overlap tính cảnh báo (0..1, mặc định 0.3).",
          default: 0.3,
        },
      },
    },
  },
  {
    name: "mcp__analysis__summarize_campaign_health",
    description:
      "Tóm tắt sức khỏe campaign theo định dạng narrative ngắn cho UA Lead, kèm 3 bullet hành động.",
    group: "analysis",
    version: "v2.3.0",
    inputSchema: {
      type: "object",
      required: ["campaignId"],
      properties: {
        campaignId: { type: "string", description: "ID campaign." },
        windowDays: {
          type: "integer",
          description: "Số ngày lookback (mặc định 7).",
          default: 7,
        },
      },
    },
  },
  {
    name: "mcp__metric__get_spend_breakdown",
    description:
      "Lấy spend chi tiết theo campaign / adset / ad trong khoảng thời gian, có thể group theo ngày hoặc tổng.",
    group: "metric",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["adAccountId", "from", "to"],
      properties: {
        adAccountId: { type: "string", description: "ID ad account." },
        from: { type: "string", description: "Ngày bắt đầu (YYYY-MM-DD)." },
        to: { type: "string", description: "Ngày kết thúc (YYYY-MM-DD)." },
        groupBy: {
          type: "string",
          description: "campaign | adset | ad | day (mặc định campaign).",
          enum: ["campaign", "adset", "ad", "day"],
          default: "campaign",
        },
      },
    },
  },
  {
    name: "mcp__metric__get_install_funnel",
    description:
      "Trả về funnel impressions → clicks → installs → CPI cho ad account / campaign trong khoảng thời gian.",
    group: "metric",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["scope", "scopeId", "from", "to"],
      properties: {
        scope: {
          type: "string",
          description: "ad_account | campaign | adset.",
          enum: ["ad_account", "campaign", "adset"],
        },
        scopeId: { type: "string", description: "ID tương ứng scope." },
        from: { type: "string", description: "Ngày bắt đầu (YYYY-MM-DD)." },
        to: { type: "string", description: "Ngày kết thúc (YYYY-MM-DD)." },
      },
    },
  },
  {
    name: "mcp__metric__get_roas_by_cohort",
    description:
      "ROAS / D7 / D30 theo cohort ngày install, cho campaign hoặc ad set. Dữ liệu lấy từ AppsFlyer SKAdNetwork.",
    group: "metric",
    version: "v2.3.0",
    inputSchema: {
      type: "object",
      required: ["scope", "scopeId", "cohortFrom", "cohortTo"],
      properties: {
        scope: {
          type: "string",
          enum: ["campaign", "adset"],
          description: "campaign | adset.",
        },
        scopeId: { type: "string", description: "ID tương ứng." },
        cohortFrom: {
          type: "string",
          description: "Cohort install date bắt đầu (YYYY-MM-DD).",
        },
        cohortTo: {
          type: "string",
          description: "Cohort install date kết thúc (YYYY-MM-DD).",
        },
      },
    },
  },
  {
    name: "mcp__metric__get_pacing_status",
    description:
      "Tỷ lệ pacing budget hôm nay so với daily target, kèm dự báo cuối ngày.",
    group: "metric",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["campaignId"],
      properties: {
        campaignId: { type: "string", description: "ID campaign." },
      },
    },
  },
];
