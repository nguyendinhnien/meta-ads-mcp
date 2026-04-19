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
    // Agent resolves the campaign from the natural-language description via
    // the (pending) search_campaigns tool; FE no longer asks users to paste
    // an id they don't memorise.
    template: "Edit campaign [tên hoặc market của camp] đổi [field] thành [value mới]. Lý do: [...]",
    cursorAt: "[tên hoặc market của camp]",
  },
  {
    id: "duplicate",
    icon: "📑",
    label: "Duplicate campaign",
    template: "Duplicate campaign [tên hoặc market của camp] [sang thị trường khác / ad account khác] với audience [new target]. Giữ nguyên creative.",
    cursorAt: "[tên hoặc market của camp]",
  },
  {
    id: "analyze",
    icon: "📊",
    label: "Analyze performance",
    template: "Phân tích performance campaign [tên hoặc market của camp] tuần qua vs tuần trước. Focus: CTR, CPI, ROAS.",
    cursorAt: "[tên hoặc market của camp]",
    betaBadge: true,
  },
];

export function getQuickAction(id: QuickActionId): QuickAction | undefined {
  return QUICK_ACTIONS.find((a) => a.id === id);
}
