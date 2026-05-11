import type { AgentDescriptor, AgentId } from "@/lib/types/agent-objects";

export const AGENT_CATALOG: readonly AgentDescriptor[] = [
  {
    id: "daily_ua_manager",
    displayName: "Daily UA Manager",
    purpose: "Tạo daily UA brief đã verify data, watchlist và recommendation an toàn.",
    goodFor: ["Daily morning brief", "Multi-account snapshot", "Watchlist và blockers"],
    needs: ["workspace", "game", "adAccount"],
    boundary: "Analysis và preview only. Execute requires explicit confirmation.",
    primaryCta: "Tạo brief UA hôm nay",
    category: "Daily Operations",
    schedulable: true,
  },
  {
    id: "budget_autopilot",
    displayName: "Budget Autopilot",
    purpose: "Khuyến nghị scale/hold/reduce/pause cho budget an toàn.",
    goodFor: ["Daily budget review", "Account hit/miss target"],
    needs: ["workspace", "adAccount"],
    boundary: "Preview-only; execute chỉ sau khi anh xác nhận rõ.",
    primaryCta: "Kiểm tra scale/hold/reduce",
    category: "Budget",
    schedulable: true,
  },
  {
    id: "creative_testing",
    displayName: "Creative Testing",
    purpose: "Phân loại creative: winner/loser/fatigue, đề xuất safe test.",
    goodFor: ["Tuần phân tích creative", "Đề xuất safe test plan"],
    needs: ["workspace", "adAccount", "campaign", "metricWindow"],
    boundary: "Preview-only; internal execute chỉ sau xác nhận.",
    primaryCta: "Phân loại creative",
    category: "Creative",
    schedulable: false,
  },
  {
    id: "generalist",
    displayName: "Generalist",
    purpose: "Hỏi đáp tự do, không inject specialist skill.",
    goodFor: ["Khám phá tự do", "Câu hỏi không thuộc 3 domain trên"],
    needs: [],
    boundary: "Legacy chat path.",
    primaryCta: "Hỏi bất kỳ",
    category: "General",
    schedulable: false,
  },
] as const;

export function getAgentById(id: string): AgentDescriptor | undefined {
  return AGENT_CATALOG.find((a) => a.id === (id as AgentId));
}

export function getSchedulableAgents(): AgentDescriptor[] {
  return AGENT_CATALOG.filter((a) => a.schedulable);
}
