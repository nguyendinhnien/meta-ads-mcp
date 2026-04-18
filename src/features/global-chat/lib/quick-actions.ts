export type QuickActionId = "create" | "edit" | "duplicate" | "analyze";

export type QuickAction = {
  id: QuickActionId;
  icon: string;
  label: string;
  template: string;
  cursorAt: string;
  betaBadge?: boolean;
};

export const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    id: "create",
    icon: "🚀",
    label: "Create campaign",
    template: "Tạo campaign UA cho game [tên game], target [iOS/Android], budget [$X]/day, audience [mô tả]. Optimization: [CPI/ROAS/MAI].",
    cursorAt: "[tên game]",
  },
  {
    id: "edit",
    icon: "✏️",
    label: "Edit campaign",
    template: "Edit campaign [campaign_id] đổi [field] thành [value mới]. Lý do: [...]",
    cursorAt: "[campaign_id]",
  },
  {
    id: "duplicate",
    icon: "📑",
    label: "Duplicate campaign",
    template: "Duplicate campaign [campaign_id] sang ad account [target_ad_account] với audience [new target]. Giữ nguyên creative.",
    cursorAt: "[campaign_id]",
  },
  {
    id: "analyze",
    icon: "📊",
    label: "Analyze performance [beta]",
    template: "Phân tích performance campaign [campaign_id] tuần qua vs tuần trước. Focus: CTR, CPI, ROAS.",
    cursorAt: "[campaign_id]",
    betaBadge: true,
  },
];

export function getQuickAction(id: QuickActionId): QuickAction | undefined {
  return QUICK_ACTIONS.find((a) => a.id === id);
}
