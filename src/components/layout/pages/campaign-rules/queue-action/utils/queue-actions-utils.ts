// components/queue-actions/utils/queueActionsUtils.ts
import type {
  DecreaseBudgetParams,
  IncreaseBudgetParams,
  QueueActionFilter,
  RebalanceBudgetParams,
  RuleAction,
  RulePending,
} from "@/lib/types-rule";
import { OptimizerFilters } from "@/components/custom/campaign-rules/rule-filter";
import { format } from "date-fns";

export function formatRequestedAt(dateString: string): string {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

export const formatAction = (rule: RulePending): string => {
  return rule.actions
    .map((action: RuleAction) => {
      let valueText = "";
      const value = action.params?.value;
      const params = action.params as
        | IncreaseBudgetParams
        | DecreaseBudgetParams
        | RebalanceBudgetParams
        | null;

      switch (action.type) {
        case "increase_budget":
        case "decrease_budget":
          if (typeof value === "number") {
            const sign = action.type === "increase_budget" ? "+" : "-";
            const unit = params?.method === "percentage" ? "%" : "";
            valueText = `${sign}${value}${unit}`;
          } else {
            valueText = "[Invalid Value]";
          }
          return `${action.type === "increase_budget" ? "Increase Budget by" : "Decrease Budget by"} ${valueText}`;

        case "rebalance_budget":
          if (params?.method === "shift") {
            valueText = "Shift";
          } else if (typeof value === "number") {
            const unit = params?.method === "percentage" ? "%" : "";
            valueText = `${value}${unit}`;
          } else {
            valueText = "[Invalid Value]";
          }
          return `Switch Budget: ${valueText}`;

        case "set_budget":
          if (typeof value === "number") {
            valueText = `${value}`;
          } else if (typeof value === "string" && value.trim() !== "") {
            valueText = value;
          } else {
            valueText = "[No Value]";
          }
          return `Set Budget to ${valueText}`;

        case "pause":
          return "Pause Target";

        case "start":
          return "Start Target";

        default:
          if (typeof value === "number") {
            valueText = value.toString();
          } else if (value !== null && value !== undefined) {
            valueText = String(value);
          } else {
            valueText = "[No Value]";
          }
          return `${action.type} ${valueText}`;
      }
    })
    .join("\n");
};

export function toQueueActionFilter(filters: OptimizerFilters): QueueActionFilter {
  const requestedAfter = filters.dateRange.from
    ? format(filters.dateRange.from, "yyyy-MM-dd")
    : undefined;
  const requestedBefore = filters.dateRange.to
    ? format(filters.dateRange.to, "yyyy-MM-dd")
    : undefined;

  return {
    target_type: filters.target,
    dateAfter: requestedAfter,
    dateBefore: requestedBefore,
    platform: filters.platform,
    app_code: filters.game,
    country_code: filters.countryCode,
    campaign_names_or_ids: [filters.campaignName],
    adset_names_or_ids: [filters.adsetName],
    rule_names_or_ids: [filters.ruleName],
  };
}

export function formatTimeRemaining(seconds: number | null): string {
  if (seconds === null) return "--";

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.length > 0 ? parts.join(" ") : "0m";
}

export function formatTimeRemainingTo(expireString: string): string {
  const seconds = Math.max(0, (new Date(expireString).getTime() - Date.now()) / 1000);
  return formatTimeRemaining(seconds);
}
