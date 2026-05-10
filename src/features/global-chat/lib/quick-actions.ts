import type { BuiltinAgentId } from "@/lib/types/agent-objects";

export type QuickActionId = "create" | "edit" | "duplicate" | "analyze";

export type QuickAction = {
  id: QuickActionId;
  icon: string;
  label: string;
  /**
   * Agent the chip auto-activates on click. Picks the right specialist so
   * the user can immediately submit their request without thinking about
   * which agent fits the task.
   */
  agent: BuiltinAgentId;
  /**
   * Three preset prompts shown when the user opens the chip's popover.
   * Each option is "agent-led" (asks the specialist to recommend / review
   * / propose) so the user picks an intent and can submit immediately —
   * no bracket-style placeholders to fill in. `options[0]` is the
   * canonical default used by keyboard slash commands.
   */
  options: readonly [string, string, string];
  betaBadge?: boolean;
};

export const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    id: "create",
    icon: "🚀",
    label: "Create campaign",
    agent: "creative_testing",
    options: [
      "Em recommend setup campaign cho game mới sắp launch — budget, audience, structure",
      "Em đề xuất plan test creative angle mới — chia theo concept / hook / format",
      "Em propose mở rộng winning campaign sang market mới phù hợp",
    ],
  },
  {
    id: "edit",
    icon: "✏️",
    label: "Edit campaign",
    agent: "generalist",
    options: [
      "Em review budget allocation hiện tại — propose redistribute giữa các campaign",
      "Em đánh giá audience targeting — đề xuất tinh chỉnh dựa trên performance",
      "Em check optimization goal & bidding strategy — recommend điều chỉnh",
    ],
  },
  {
    id: "duplicate",
    icon: "📑",
    label: "Duplicate campaign",
    agent: "creative_testing",
    options: [
      "Em chọn winning campaign + đề xuất duplicate sang market phù hợp",
      "Em duplicate top adset với audience variant để scale",
      "Em propose duplicate variant để A/B test (creative / audience / placement)",
    ],
  },
  {
    id: "analyze",
    icon: "📊",
    label: "Analyze performance",
    agent: "daily_ua_manager",
    options: [
      "Daily review: tổng quan performance hôm qua, highlight bất thường",
      "Compare week-over-week: chỗ improve, chỗ drop đáng chú ý — drill-down lý do",
      "Spotlight top + bottom performer tuần qua, propose action",
    ],
    betaBadge: true,
  },
];

export function getQuickAction(id: QuickActionId): QuickAction | undefined {
  return QUICK_ACTIONS.find((a) => a.id === id);
}
