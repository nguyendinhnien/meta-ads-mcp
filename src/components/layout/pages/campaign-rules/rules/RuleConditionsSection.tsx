"use client";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { CheckIcon, ChevronsUpDownIcon, HelpCircleIcon, PlusIcon, XIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { RuleCondition, RuleCreateInput } from "@/lib/types-rule";
import { CreateRuleConst } from "@/constants/rules-constants";
import { FixedSizeList as List } from "react-window";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import React, { useState } from "react";
import { cn } from "@/lib/utils";

const VISIBLE_COUNT = 30;
const ITEM_HEIGHT = 35;

interface RuleConditionsSectionProps {
  appList: string[];
  formData: RuleCreateInput;
  handleAddCondition: (group?: string) => void;
  handleRemoveCondition: (index: number) => void;
  updateCondition: (
    index: number,
    field: keyof RuleCondition,
    value: string | number | null,
  ) => void;
  validationErrors?: Record<string, string>;
}

const PLATFORMS = [
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
];

// prettier-ignore
// Helper function to get a descriptive label for an operator
const getOperatorLabel = (operatorValue: string): string => {
  switch (operatorValue) {
    case ">": return "lớn hơn";
    case "<": return "nhỏ hơn";
    case ">=": return "lớn hơn hoặc bằng";
    case "<=": return "nhỏ hơn hoặc bằng";
    case "==": return "bằng";
    case "!=": return "không bằng";
    case "%_avg_above": return "% trên trung bình";
    case "%_avg_below": return "% dưới trung bình";
    case "%_total_above": return "% trên tổng";
    case "%_total_below": return "% dưới tổng";
    case "top_%":
    case "top_abs":
      return "Top";
    case "bottom_%":
    case "bottom_abs":
      return "Bottom";
    // Add other specific cases if needed, e.g., for product_is, ranking, etc.
    default:
      const op = CreateRuleConst.operators
        .flatMap((g) => g.options)
        .find((o) => o.value === operatorValue);
      return op ? op.label : operatorValue; // Fallback to original label or value
  }
};

// prettier-ignore
// Helper function to get a symbol for an operator - often itself for basic operators
const getOperatorSymbol = (operatorValue: string): string => {
  // For more complex operators, mapping might be needed if stored value differs from desired symbol
  // For now, most basic values are already symbols.
  switch (operatorValue) {
    case ">": return ">";
    case "<": return "<";
    case ">=": return ">=";
    case "<=": return "<=";
    case "==": return "==";
    case "!=": return "!=";
    // Other cases might need special handling if the stored value isn't the direct symbol
    // For "%_avg_above", you might want to return something like "> avg"
    // but the percentage (X%) is handled in simpleAggregationExample.
    // Keeping it as is for clarity in the formula part (in parentheses).
    default:
      return operatorValue;
  }
};

const PERCENTAGE_OPERATORS = [
  "%_avg_above",
  "%_avg_below",
  "%_total_above",
  "%_total_below",
  "top_%",
  "bottom_%",
];

const VALUE_OPERATORS = [
  "%top_abs",
  "%bottom_abs",
];

const PERCENTAGE_METRICS = ["cti", "ctr", "rr", "roas", "cv"];

const GROUP_COMPARISON_OPERATORS = [
  "%_avg_above",
  "%_avg_below",
  "%_total_above",
  "%_total_below",
  "top_%",
  "top_abs",
  "bottom_%",
  "bottom_abs",
];

const isGroupOperation = (operatorValue: string): boolean => {
  return GROUP_COMPARISON_OPERATORS.includes(operatorValue);
};

const isPercentageMetric = (metric: string): boolean => {
  if (!metric || typeof metric !== "string") {
    return false;
  }

  // Convert to lowercase for case-insensitive matching
  const lowerMetric = metric.toLowerCase();

  if (lowerMetric === "cti" || lowerMetric === "ctr") {
    return true;
  }

  // Check for rr pattern (rr followed by numbers)
  const rrPattern = /^rr\d+$/;
  if (rrPattern.test(lowerMetric)) {
    return true;
  }

  // Check for roas pattern (roas followed by numbers)
  const roasPattern = /^roas\d+$/;
  if (roasPattern.test(lowerMetric)) {
    return true;
  }

  // Check for cv pattern (cv followed by numbers)
  const cvPattern = /^cv\d+$/;
  if (cvPattern.test(lowerMetric)) {
    return true;
  }

  return false;
};

const isShowingPercentageValue = (metric: string, operator: string): boolean => {
  if (PERCENTAGE_OPERATORS.includes(operator)) return true;
  if (VALUE_OPERATORS.includes(operator)) return false;
  return isPercentageMetric(metric);
}

export function RuleConditionsSection({
  appList,
  formData,
  handleAddCondition,
  handleRemoveCondition,
  updateCondition,
  validationErrors,
}: RuleConditionsSectionProps) {
  const [openAppSelect, setOpenAppSelect] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");

  // Define Metric Types and Group Comparison Operators
  const RATIO_METRICS = ["cpi", "cpm", "ctr", "cti", "cpc"];
  const VALUE_METRICS = ["spend", "clicks", "installs", "impressions"];
  const GROUP_COMPARISON_OPERATORS = [
    "%_avg_above",
    "%_avg_below",
    "%_total_above",
    "%_total_below",
  ];
  const RANKING_OPERATORS = ["top_%", "top_abs", "bottom_%", "bottom_abs"];

  const isProductMetric = (metric: string) => {
    return CreateRuleConst.metrics.some(
      (group) =>
        group.label === "Product" && group.options.some((option) => option.value === metric),
    );
  };

  const splitGameValue = (game: string | null) => {
    if (!game) return { gameId: "", platform: "", country: "" };
    const [gameId, platform, country] = game.split("|");
    return {
      gameId: gameId || "",
      platform: platform || "",
      country: country || "",
    };
  };

  const updateGameValue = (
    index: number,
    field: "gameId" | "platform" | "country",
    value: string,
  ) => {
    const currentGame = formData.conditions[index].game || "";
    const { gameId, platform, country } = splitGameValue(currentGame);

    const newGameValue = {
      gameId: field === "gameId" ? value : gameId,
      platform: field === "platform" ? value : platform,
      country: field === "country" ? value : country,
    };

    const concatenatedValue = `${newGameValue.gameId}|${newGameValue.platform}|${newGameValue.country}`;
    updateCondition(index, "game", concatenatedValue);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">Conditions</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleAddCondition()}
            className="flex items-center gap-1"
          >
            <PlusIcon className="h-4 w-4" />
            Add Condition
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {formData.conditions.map((condition, index) => {
          const { gameId, platform, country } = splitGameValue(condition.game || null);
          const filteredApps = searchValue
            ? appList.filter((app) => app.toLowerCase().includes(searchValue.toLowerCase()))
            : appList;

          // Determine available aggregations and if the select should be disabled
          let availableAggregations = [...CreateRuleConst.aggregation];
          let aggregationSelectDisabled = false;
          const currentMetric = condition.metric;
          const currentOperatorValue = condition.operator;
          const currentWindowDays = condition.window_days || 7;

          // Logic for detailedAggregationDescription and simpleAggregationExample
          let detailedAggregationDescription: string | null = null;
          let simpleAggregationExample: string | null = null;

          const metricOption = CreateRuleConst.metrics
            .flatMap((group) => group.options)
            .find((opt) => opt.value === currentMetric);
          const metricLabel = metricOption?.label || currentMetric;

          if (GROUP_COMPARISON_OPERATORS.includes(currentOperatorValue)) {
            aggregationSelectDisabled = true;
            const isAboveOperator = currentOperatorValue.includes("_above");
            const comparisonWord = isAboveOperator ? "cao hơn" : "thấp hơn";
            const comparisonSymbol = isAboveOperator ? ">" : "<";
            const percentageValue = condition.value; // This is X% from user input

            if (RATIO_METRICS.includes(currentMetric)) {
              availableAggregations = [{ value: "total", label: "Total" }];
              detailedAggregationDescription = `Khi so sánh nhóm với metric tỷ lệ '${metricLabel}', Aggregation luôn là 'Total'. Hệ thống sẽ tính toán '${metricLabel}' của đối tượng đang xét và so sánh nó với '${metricLabel}' tổng hợp của cả nhóm.`;

              let targetMetricFormula = "TargetNumerator / TargetDenominator"; // Default placeholder
              let groupMetricFormula =
                "SUM(Numerator từng thành viên nhóm) / SUM(Denominator từng thành viên nhóm)"; // Default placeholder

              // Specific formulas for known ratio metrics
              if (currentMetric.toLowerCase() === "cpc") {
                targetMetricFormula = "TargetSpend / TargetClicks";
                groupMetricFormula =
                  "SUM(Spend từng thành viên nhóm) / SUM(Clicks từng thành viên nhóm)";
              } else if (currentMetric.toLowerCase() === "cpi") {
                targetMetricFormula = "TargetSpend / TargetInstalls";
                groupMetricFormula =
                  "SUM(Spend từng thành viên nhóm) / SUM(Installs từng thành viên nhóm)";
              } else if (currentMetric.toLowerCase() === "cpm") {
                targetMetricFormula = "(TargetSpend / TargetImpressions) * 1000";
                groupMetricFormula =
                  "(SUM(Spend từng thành viên nhóm) / SUM(Impressions từng thành viên nhóm)) * 1000";
              } else if (currentMetric.toLowerCase() === "ctr") {
                targetMetricFormula = "(TargetClicks / TargetImpressions) * 100"; // As percentage
                groupMetricFormula =
                  "(SUM(Clicks từng thành viên nhóm) / SUM(Impressions từng thành viên nhóm)) * 100";
              } else if (currentMetric.toLowerCase() === "cti") {
                targetMetricFormula = "(TargetInstalls / TargetClicks) * 100"; // As percentage
                groupMetricFormula =
                  "(SUM(Installs từng thành viên nhóm) / SUM(Clicks từng thành viên nhóm)) * 100";
              }

              simpleAggregationExample = `Ví dụ: "${metricLabel} ${currentWindowDays} ngày của Campaign này phải ${comparisonWord} ${percentageValue}% so với ${metricLabel} tổng ${currentWindowDays} ngày của cả nhóm."
Các bước:
1. Tính ${metricLabel} của đối tượng: TargetMetric = ${targetMetricFormula} (cho giai đoạn ${currentWindowDays} ngày).
2. Tính ${metricLabel} của nhóm: GroupMetric_Total = ${groupMetricFormula} (cho giai đoạn ${currentWindowDays} ngày).
3. Tính ngưỡng: Threshold = GroupMetric_Total * (1 ${isAboveOperator ? "+" : "-"} (${percentageValue}/100)).
4. So sánh: TargetMetric ${comparisonSymbol} Threshold ?`;
            } else if (VALUE_METRICS.includes(currentMetric)) {
              availableAggregations = [{ value: "avg", label: "Average" }];
              detailedAggregationDescription = `Khi so sánh nhóm với metric giá trị '${metricLabel}', Aggregation luôn là 'Average'. Hệ thống sẽ tính giá trị trung bình hàng ngày của '${metricLabel}' cho đối tượng đang xét và so sánh nó với giá trị trung bình hàng ngày của '${metricLabel}' cho cả nhóm.`;
              simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình/ngày của Ad này trong ${currentWindowDays} ngày qua phải ${comparisonWord} ${percentageValue}% so với ${metricLabel} trung bình/ngày của tất cả Ads trong nhóm."
Các bước:
1. Tính ${metricLabel} trung bình/ngày của đối tượng: TargetMetric_Avg = SUM(${metricLabel} đối tượng trong ${currentWindowDays} ngày) / ${currentWindowDays}.
2. Tính ${metricLabel} trung bình/ngày của nhóm: GroupMetric_Avg = SUM(${metricLabel} trung bình/ngày của từng thành viên) / Số lượng thành viên.
3. Tính ngưỡng: Threshold = GroupMetric_Avg * (1 ${isAboveOperator ? "+" : "-"} (${percentageValue}/100)).
4. So sánh: TargetMetric_Avg ${comparisonSymbol} Threshold ?`;
            } else if (isProductMetric(currentMetric)) {
              availableAggregations = [{ value: "avg", label: "Average" }];
              detailedAggregationDescription = `Khi so sánh nhóm với Product Metric '${metricLabel}', Aggregation luôn là 'Average'. Hệ thống sẽ tính giá trị trung bình (thường là hàng ngày) của '${metricLabel}' cho đối tượng đang xét và so sánh với giá trị trung bình của '${metricLabel}' cho cả nhóm.`;
              simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình (trong ${currentWindowDays} ngày) của Game này phải ${comparisonWord} ${percentageValue}% so với ${metricLabel} trung bình (trong ${currentWindowDays} ngày) của cả nhóm."
Các bước:
1. Tính ${metricLabel} trung bình của đối tượng: TargetProductMetric_Avg.
2. Tính ${metricLabel} trung bình của nhóm: GroupProductMetric_Avg.
3. Tính ngưỡng: Threshold = GroupProductMetric_Avg * (1 ${isAboveOperator ? "+" : "-"} (${percentageValue}/100)).
4. So sánh: TargetProductMetric_Avg ${comparisonSymbol} Threshold ?`;
            } else {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === condition.aggregation,
              );
              if (availableAggregations.length === 0)
                availableAggregations = [{ value: "avg", label: "Average" }];
            }
          } else if (RANKING_OPERATORS.includes(currentOperatorValue)) {
            aggregationSelectDisabled = false; // User can choose aggregation for ranking
            const isTopOperator = currentOperatorValue.startsWith("top");
            const isPercentageOperator = currentOperatorValue.endsWith("%");
            const rankingOrder = isTopOperator
              ? isProductMetric(currentMetric) || RATIO_METRICS.includes(currentMetric)
                ? "thấp nhất"
                : "cao nhất"
              : isProductMetric(currentMetric) || RATIO_METRICS.includes(currentMetric)
                ? "cao nhất"
                : "thấp nhất"; // For metrics like CPI, top means lowest values.
            const rankValue = condition.value;
            const rankUnit = isPercentageOperator ? "%" : "#";

            // Determine available aggregations based on metric type
            if (RATIO_METRICS.includes(currentMetric)) {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg" || opt.value === "total",
              );
            } else if (VALUE_METRICS.includes(currentMetric)) {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg" || opt.value === "total",
              );
            } else if (isProductMetric(currentMetric)) {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg",
              );
            } else {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg" || opt.value === "total",
              );
            }
            // Ensure a valid aggregation is selected, defaulting to 'avg' if current is invalid
            if (!availableAggregations.some((agg) => agg.value === condition.aggregation)) {
              updateCondition(index, "aggregation", "avg");
            }

            const aggLabel =
              availableAggregations
                .find((a) => a.value === condition.aggregation)
                ?.label.toLowerCase() || condition.aggregation;

            detailedAggregationDescription = `Xếp hạng đối tượng dựa trên '${metricLabel}' (tính theo '${aggLabel}', ${currentWindowDays} ngày). Hệ thống sẽ tính toán '${metricLabel}' cho tất cả các đối tượng trong nhóm, xếp hạng chúng, sau đó kiểm tra xem đối tượng hiện tại có nằm trong ${getOperatorLabel(currentOperatorValue)} ${rankValue}${rankUnit} (theo thứ tự ${rankingOrder}) hay không.`;

            simpleAggregationExample = `Ví dụ: Đối tượng này phải nằm trong ${getOperatorLabel(currentOperatorValue)} ${rankValue}${rankUnit} của nhóm, xét theo '${metricLabel}' (${aggLabel}, ${currentWindowDays} ngày) ${rankingOrder}. (${currentOperatorValue}_${condition.aggregation}_${currentMetric}_${currentWindowDays}d = ${rankValue})`;
          } else {
            // Not a group comparison or ranking operator
            aggregationSelectDisabled = false;
            if (RATIO_METRICS.includes(currentMetric)) {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg" || opt.value === "total",
              );
              detailedAggregationDescription = `Với metric tỷ lệ '${metricLabel}', bạn có thể chọn:
• **Average**: Sử dụng giá trị trung bình hàng ngày của '${metricLabel}' trong ${currentWindowDays} ngày qua.
• **Total**: Sử dụng giá trị tổng hợp của '${metricLabel}' trong ${currentWindowDays} ngày qua, phản ánh hiệu suất chung của metric đó trên toàn giai đoạn (ví dụ: CPI tổng thể = Tổng Spend / Tổng Installs của riêng đối tượng đó trong ${currentWindowDays} ngày).`;
              if (condition.aggregation === "avg") {
                simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình/ngày (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (avg_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
              } else if (condition.aggregation === "total") {
                simpleAggregationExample = `Ví dụ: "${metricLabel} tổng (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (total_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
              } else {
                simpleAggregationExample = `Chọn 'Average' hoặc 'Total' để xem ví dụ cụ thể.`;
              }
            } else if (VALUE_METRICS.includes(currentMetric)) {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg" || opt.value === "total",
              );
              detailedAggregationDescription = `Với metric giá trị '${metricLabel}', bạn có thể chọn:
• **Average**: Sử dụng giá trị trung bình hàng ngày của '${metricLabel}' trong ${currentWindowDays} ngày qua.
• **Total**: Sử dụng tổng giá trị '${metricLabel}' tích lũy trong ${currentWindowDays} ngày qua.`;

              const aggLabel = condition.aggregation === "avg" ? "trung bình/ngày" : "tổng";
              const aggPrefix = condition.aggregation === "avg" ? "avg" : "total";
              simpleAggregationExample = `Ví dụ: "${metricLabel} ${aggLabel} (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (${aggPrefix}_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
            } else if (isProductMetric(currentMetric)) {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg",
              );
              detailedAggregationDescription = `Với Product Metric '${metricLabel}', chỉ Aggregation 'Average' được hỗ trợ. Hệ thống sẽ tính giá trị trung bình của metric (thường là hàng ngày nếu có ý nghĩa) trong ${currentWindowDays} ngày.`;
              if (condition.aggregation === "avg") {
                simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (avg_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
              } else {
                // Nếu aggregation hiện tại không phải 'avg', ví dụ 'total' từ trước, hiển thị thông báo chung.
                simpleAggregationExample = `Ví dụ khi chọn 'Average': "${metricLabel} trung bình (${currentWindowDays} ngày) ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (avg_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
                // Cân nhắc reset: updateCondition(index, "aggregation", "avg") nếu muốn tự động chuyển.
              }
            } else {
              availableAggregations = CreateRuleConst.aggregation.filter(
                (opt) => opt.value === "avg" || opt.value === "total",
              );
            }
          }

          const Row = ({
            index: rowIndex,
            style,
          }: {
            index: number;
            style: React.CSSProperties;
          }) => {
            const app = filteredApps[rowIndex];
            const { gameId } = splitGameValue(formData.conditions[index].game || null);

            return (
              <div style={style}>
                <CommandItem
                  key={app}
                  value={app}
                  onSelect={(currentValue) => {
                    updateGameValue(index, "gameId", currentValue);
                    setOpenAppSelect(null);
                  }}
                >
                  <CheckIcon
                    className={cn("mr-2 h-4 w-4", gameId === app ? "opacity-100" : "opacity-0")}
                  />
                  {app}
                </CommandItem>
              </div>
            );
          };

          return (
            <div key={index} className="relative space-y-3 rounded-md border p-4">
              <button
                onClick={() => handleRemoveCondition(index)}
                className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                aria-label="Remove condition"
              >
                <XIcon className="h-4 w-4" />
              </button>
              {formData.conditions.length >= 1 && (
                <Label className="mb-4 block font-semibold">Condition #{index + 1}</Label>
              )}

              <div className="grid grid-cols-1 items-start gap-y-4 lg:grid-cols-[minmax(0,_1fr)_auto] lg:gap-x-4">
                {/* LEFT PANE: Inputs */}
                <div className="space-y-4">
                  {/* Row 1: Metric, Operator, Value */}
                  <div className="grid grid-cols-1 items-start gap-x-4 gap-y-2 md:grid-cols-3">
                    <div>
                      <Label htmlFor={`metric-${index}`}>Metric</Label>
                      <Select
                        value={condition.metric}
                        onValueChange={(value) => {
                          updateCondition(index, "metric", value);
                          if (!isProductMetric(value)) {
                            updateCondition(index, "game", null);
                          }
                        }}
                      >
                        <SelectTrigger id={`metric-${index}`}>
                          <SelectValue placeholder="Select metric" />
                        </SelectTrigger>
                        <SelectContent>
                          {CreateRuleConst.metrics.map((group) => (
                            <SelectGroup key={group.label}>
                              <SelectLabel>{group.label}</SelectLabel>
                              {group.options.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                  disabled={option.disabled}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor={`operator-${index}`}>Operator</Label>
                      <Select
                        value={condition.operator}
                        onValueChange={(value) => {
                          updateCondition(index, "operator", value);
                          if (isGroupOperation(value)) {
                            const currentValue = condition.value;
                            updateCondition(index, "value", Math.abs(Number(currentValue)));
                          }
                        }}
                      >
                        <SelectTrigger id={`operator-${index}`}>
                          <SelectValue placeholder="Select operator" />
                        </SelectTrigger>
                        <SelectContent>
                          {CreateRuleConst.operators.map((group) => {
                            if (isProductMetric(condition.metric)) {
                              if (group.label === "Basic Comparison") {
                                const basicOperators = group.options.filter((op) =>
                                  [">", "<", ">=", "<=", "==", "!="].includes(op.value),
                                );
                                if (basicOperators.length === 0) return null;
                                return (
                                  <SelectGroup key={group.label}>
                                    <SelectLabel>{group.label}</SelectLabel>
                                    {basicOperators.map((op) => (
                                      <SelectItem key={op.value} value={op.value}>
                                        {op.label}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                );
                              }
                              return null; // Hide other groups for Product Metrics
                            } else {
                              // Original logic for non-Product Metrics
                              const filteredOptions = group.options.filter(
                                (op) => !op.value.startsWith("product_"),
                              );
                              if (filteredOptions.length === 0) {
                                return null;
                              }
                              return (
                                <SelectGroup key={group.label}>
                                  <SelectLabel>{group.label}</SelectLabel>
                                  {filteredOptions.map((op) => {
                                    let isDisabled = false;
                                    if (
                                      RATIO_METRICS.includes(condition.metric) &&
                                      (op.value === "%_avg_above" || op.value === "%_avg_below")
                                    ) {
                                      isDisabled = true;
                                    }
                                    if (
                                      VALUE_METRICS.includes(condition.metric) &&
                                      (op.value === "%_total_above" || op.value === "%_total_below")
                                    ) {
                                      isDisabled = true;
                                    }
                                    return (
                                      <SelectItem
                                        key={op.value}
                                        value={op.value}
                                        disabled={isDisabled}
                                      >
                                        {op.label}
                                      </SelectItem>
                                    );
                                  })}
                                </SelectGroup>
                              );
                            }
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor={`value-${index}`}>Value</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id={`value-${index}`}
                          type="number"
                          value={condition.value}
                          step={1}
                          onChange={(e) => {
                            const value = e.target.value;
                            const regex = /^-?\d*\.?\d{0,2}$/;

                            if (value === "" || regex.test(value)) {
                              updateCondition(index, "value", value === "" ? "" : Number(value));
                            }
                          }}
                          onBlur={(e) => {
                            // Format to 2 decimal places on blur if there's a value
                            const value = e.target.value;
                            if (value && !isNaN(Number(value))) {
                              const numValue = isGroupOperation(condition.operator)
                                ? Math.abs(Number(value))
                                : Number(value);
                              const formattedValue = numValue.toFixed(2);
                              updateCondition(index, "value", Number(formattedValue));
                              // Force input to show formatted value
                              e.target.value = formattedValue;
                            } else {
                              updateCondition(index, "value", 0);
                            }
                          }}
                          placeholder="Value"
                        />
                        <span
                          className="border-input flex h-9 w-[80px] min-w-0 items-center rounded-md border px-2 py-2"
                          aria-disabled="true"
                        >
                          {isShowingPercentageValue(condition.metric, condition.operator) ? "%" : "Value"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Window Days, Aggregation */}
                  <div className="grid grid-cols-1 items-start gap-x-4 gap-y-2 md:grid-cols-2">
                    <div>
                      <Label htmlFor={`window_days-${index}`}>Window Days</Label>
                      <Select
                        value={condition.window_days?.toString()}
                        onValueChange={(value) =>
                          updateCondition(index, "window_days", Number(value))
                        }
                      >
                        <SelectTrigger id={`window_days-${index}`}>
                          <SelectValue placeholder="Select days" />
                        </SelectTrigger>
                        <SelectContent>
                          {CreateRuleConst.windowDays.map((day) => (
                            <SelectItem key={day.value} value={day.value.toString()}>
                              {day.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor={`aggregation-${index}`}>Aggregation</Label>
                      <Select
                        value={condition.aggregation || "avg"}
                        onValueChange={(value) => updateCondition(index, "aggregation", value)}
                        disabled={aggregationSelectDisabled}
                      >
                        <SelectTrigger id={`aggregation-${index}`}>
                          <SelectValue placeholder="Select aggregation" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableAggregations.map((aggOption) => (
                            <SelectItem
                              key={aggOption.value}
                              value={aggOption.value}
                              disabled={
                                isProductMetric(currentMetric) &&
                                aggOption.value !== "avg" &&
                                !GROUP_COMPARISON_OPERATORS.includes(currentOperatorValue) &&
                                !RANKING_OPERATORS.includes(currentOperatorValue)
                              }
                            >
                              {aggOption.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row 3 (If Product Metric): GameID, Platform, Country */}
                  {isProductMetric(condition.metric) && (
                    <div className="grid grid-cols-1 items-start gap-x-4 gap-y-2 md:grid-cols-3">
                      <div>
                        <Label>Game ID</Label>
                        <Popover
                          open={openAppSelect === index}
                          onOpenChange={(open) => setOpenAppSelect(open ? index : null)}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={openAppSelect === index}
                              className="w-full justify-between"
                            >
                              {gameId || "Select an app..."}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-[200px] p-0"
                            align="start"
                            onPointerDownOutside={(e) => e.preventDefault()}
                          >
                            <Command>
                              <CommandInput
                                placeholder="Search app..."
                                value={searchValue}
                                onValueChange={setSearchValue}
                              />
                              <CommandList>
                                <CommandEmpty>No app found.</CommandEmpty>
                                <CommandGroup>
                                  <div onWheel={(e) => e.stopPropagation()}>
                                    <List
                                      height={Math.min(
                                        filteredApps.length * ITEM_HEIGHT,
                                        VISIBLE_COUNT * ITEM_HEIGHT,
                                      )}
                                      itemCount={filteredApps.length}
                                      itemSize={ITEM_HEIGHT}
                                      width={200}
                                    >
                                      {Row}
                                    </List>
                                  </div>
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        {validationErrors?.[`game_id_${index}`] && (
                          <p className="mt-1 text-sm text-red-500">
                            {validationErrors[`game_id_${index}`]}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label>Platform</Label>
                        <Select
                          value={platform}
                          onValueChange={(value) => updateGameValue(index, "platform", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select platform" />
                          </SelectTrigger>
                          <SelectContent>
                            {PLATFORMS.map((p) => (
                              <SelectItem key={p.value} value={p.value}>
                                {p.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {validationErrors?.[`platform_${index}`] && (
                          <p className="mt-1 text-sm text-red-500">
                            {validationErrors[`platform_${index}`]}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label>Country</Label>
                        <Input
                          value={country}
                          onChange={(e) => updateGameValue(index, "country", e.target.value)}
                          placeholder="Enter country code"
                        />
                        {validationErrors?.[`country_${index}`] && (
                          <p className="mt-1 text-sm text-red-500">
                            {validationErrors[`country_${index}`]}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT PANE: Descriptions to be replaced by Popover */}
                <div className="space-y-3 lg:pt-5">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto flex h-auto items-center gap-1 p-1 text-blue-600 hover:text-blue-700"
                      >
                        <HelpCircleIcon className="h-4 w-4" />
                        <span>Giải thích & Ví dụ</span>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="max-h-[80vh] w-80 space-y-3 overflow-y-auto rounded-lg border border-gray-200 bg-white p-4 shadow-xl sm:w-96 md:w-[500px] lg:w-[600px] dark:border-gray-700 dark:bg-gray-800">
                      {detailedAggregationDescription && (
                        <div>
                          <h4 className="mb-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                            Cách hoạt động:
                          </h4>
                          <p className="text-xs whitespace-pre-line text-gray-600 dark:text-gray-400">
                            {detailedAggregationDescription}
                          </p>
                        </div>
                      )}
                      {simpleAggregationExample && (
                        <div>
                          <h4 className="mt-2 mb-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                            Ví dụ:
                          </h4>
                          <p className="text-xs whitespace-pre-line text-gray-600 italic dark:text-gray-400">
                            {simpleAggregationExample}
                          </p>
                        </div>
                      )}
                      {!detailedAggregationDescription && !simpleAggregationExample && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Không có giải thích chi tiết cho lựa chọn này.
                        </p>
                      )}
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
          );
        })}
        {validationErrors?.conditions && (
          <p className="text-sm text-red-500">{validationErrors.conditions}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default RuleConditionsSection;

export function RuleConditionsSectionSwitchBudget({
  appList,
  formData,
  handleAddCondition,
  handleRemoveCondition,
  updateCondition,
  validationErrors,
}: RuleConditionsSectionProps) {
  const [openAppSelect, setOpenAppSelect] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");

  // Define Metric Types and Group Comparison Operators (can be shared or redefined)
  const RATIO_METRICS = ["cpi", "cpm", "ctr", "cti", "cpc"];
  const VALUE_METRICS = ["spend", "clicks", "installs", "impressions"];
  const GROUP_COMPARISON_OPERATORS = [
    "%_avg_above",
    "%_avg_below",
    "%_total_above",
    "%_total_below",
  ];
  const RANKING_OPERATORS = ["top_%", "top_abs", "bottom_%", "bottom_abs"];

  // Filter conditions by group
  const sourceConditions = formData.conditions.filter((c) => c.group === "src");
  const destinationConditions = formData.conditions.filter((c) => c.group === "dst");

  // Handle adding condition to a specific group
  const handleAddGroupCondition = (group: string) => {
    // Call original add function and then update the group
    handleAddCondition(group);
  };

  const isProductMetric = (metric: string) => {
    return CreateRuleConst.metrics.some(
      (group) =>
        group.label === "Product" && group.options.some((option) => option.value === metric),
    );
  };

  const splitGameValue = (game: string | null) => {
    if (!game) return { gameId: "", platform: "", country: "" };
    const [gameId, platform, country] = game.split("|");
    return {
      gameId: gameId || "",
      platform: platform || "",
      country: country || "",
    };
  };

  const updateGameValue = (
    index: number,
    field: "gameId" | "platform" | "country",
    value: string,
  ) => {
    const currentGame = formData.conditions[index].game || "";
    const { gameId, platform, country } = splitGameValue(currentGame);

    const newGameValue = {
      gameId: field === "gameId" ? value : gameId,
      platform: field === "platform" ? value : platform,
      country: field === "country" ? value : country,
    };

    const concatenatedValue = `${newGameValue.gameId}|${newGameValue.platform}|${newGameValue.country}`;
    updateCondition(index, "game", concatenatedValue);
  };

  const renderConditionGroup = (
    groupName: string,
    groupLabel: string,
    conditions: typeof formData.conditions,
  ) => {
    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">{groupLabel} Conditions</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddGroupCondition(groupName)}
              className="flex items-center gap-1"
            >
              <PlusIcon className="h-4 w-4" />
              Add {groupLabel} Condition
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {conditions.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center">
              No {groupLabel.toLowerCase()} conditions added. Click the button above to add one.
            </div>
          ) : (
            conditions.map((condition, groupIndex) => {
              // Find the original index in the full conditions array
              const originalIndex = formData.conditions.findIndex((c) => c === condition);
              const { gameId, platform, country } = splitGameValue(condition.game || null);

              const filteredApps = searchValue
                ? appList.filter((app) => app.toLowerCase().includes(searchValue.toLowerCase()))
                : appList;

              // Determine available aggregations and if the select should be disabled
              let availableAggregations = [...CreateRuleConst.aggregation];
              let aggregationSelectDisabled = false;
              const currentMetric = condition.metric;
              const currentOperatorValue = condition.operator;
              const currentWindowDays = condition.window_days || 7;

              // Logic for detailedAggregationDescription and simpleAggregationExample
              let detailedAggregationDescription: string | null = null;
              let simpleAggregationExample: string | null = null;

              const metricOption = CreateRuleConst.metrics
                .flatMap((group) => group.options)
                .find((opt) => opt.value === currentMetric);
              const metricLabel = metricOption?.label || currentMetric;

              if (GROUP_COMPARISON_OPERATORS.includes(currentOperatorValue)) {
                aggregationSelectDisabled = true;
                const isAboveOperator = currentOperatorValue.includes("_above");
                const comparisonWord = isAboveOperator ? "cao hơn" : "thấp hơn";
                const comparisonSymbol = isAboveOperator ? ">" : "<";
                const percentageValue = condition.value; // This is X% from user input

                if (RATIO_METRICS.includes(currentMetric)) {
                  availableAggregations = [{ value: "total", label: "Total" }];
                  detailedAggregationDescription = `Khi so sánh nhóm với metric tỷ lệ '${metricLabel}', Aggregation luôn là 'Total'. Hệ thống sẽ tính toán '${metricLabel}' của đối tượng đang xét và so sánh nó với '${metricLabel}' tổng hợp của cả nhóm.`;

                  let targetMetricFormula = "TargetNumerator / TargetDenominator"; // Default placeholder
                  let groupMetricFormula =
                    "SUM(Numerator từng thành viên nhóm) / SUM(Denominator từng thành viên nhóm)"; // Default placeholder

                  // Specific formulas for known ratio metrics
                  if (currentMetric.toLowerCase() === "cpc") {
                    targetMetricFormula = "TargetSpend / TargetClicks";
                    groupMetricFormula =
                      "SUM(Spend từng thành viên nhóm) / SUM(Clicks từng thành viên nhóm)";
                  } else if (currentMetric.toLowerCase() === "cpi") {
                    targetMetricFormula = "TargetSpend / TargetInstalls";
                    groupMetricFormula =
                      "SUM(Spend từng thành viên nhóm) / SUM(Installs từng thành viên nhóm)";
                  } else if (currentMetric.toLowerCase() === "cpm") {
                    targetMetricFormula = "(TargetSpend / TargetImpressions) * 1000";
                    groupMetricFormula =
                      "(SUM(Spend từng thành viên nhóm) / SUM(Impressions từng thành viên nhóm)) * 1000";
                  } else if (currentMetric.toLowerCase() === "ctr") {
                    targetMetricFormula = "(TargetClicks / TargetImpressions) * 100"; // As percentage
                    groupMetricFormula =
                      "(SUM(Clicks từng thành viên nhóm) / SUM(Impressions từng thành viên nhóm)) * 100";
                  } else if (currentMetric.toLowerCase() === "cti") {
                    targetMetricFormula = "(TargetInstalls / TargetClicks) * 100"; // As percentage
                    groupMetricFormula =
                      "(SUM(Installs từng thành viên nhóm) / SUM(Clicks từng thành viên nhóm)) * 100";
                  }

                  simpleAggregationExample = `Ví dụ: "${metricLabel} ${currentWindowDays} ngày của Campaign này phải ${comparisonWord} ${percentageValue}% so với ${metricLabel} tổng ${currentWindowDays} ngày của cả nhóm."
Các bước:
1. Tính ${metricLabel} của đối tượng: TargetMetric = ${targetMetricFormula} (cho giai đoạn ${currentWindowDays} ngày).
2. Tính ${metricLabel} của nhóm: GroupMetric_Total = ${groupMetricFormula} (cho giai đoạn ${currentWindowDays} ngày).
3. Tính ngưỡng: Threshold = GroupMetric_Total * (1 ${isAboveOperator ? "+" : "-"} (${percentageValue}/100)).
4. So sánh: TargetMetric ${comparisonSymbol} Threshold ?`;
                } else if (VALUE_METRICS.includes(currentMetric)) {
                  availableAggregations = [{ value: "avg", label: "Average" }];
                  detailedAggregationDescription = `Khi so sánh nhóm với metric giá trị '${metricLabel}', Aggregation luôn là 'Average'. Hệ thống sẽ tính giá trị trung bình hàng ngày của '${metricLabel}' cho đối tượng đang xét và so sánh nó với giá trị trung bình hàng ngày của '${metricLabel}' cho cả nhóm.`;
                  simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình/ngày của Ad này trong ${currentWindowDays} ngày qua phải ${comparisonWord} ${percentageValue}% so với ${metricLabel} trung bình/ngày của tất cả Ads trong nhóm."
Các bước:
1. Tính ${metricLabel} trung bình/ngày của đối tượng: TargetMetric_Avg = SUM(${metricLabel} đối tượng trong ${currentWindowDays} ngày) / ${currentWindowDays}.
2. Tính ${metricLabel} trung bình/ngày của nhóm: GroupMetric_Avg = SUM(${metricLabel} trung bình/ngày của từng thành viên) / Số lượng thành viên.
3. Tính ngưỡng: Threshold = GroupMetric_Avg * (1 ${isAboveOperator ? "+" : "-"} (${percentageValue}/100)).
4. So sánh: TargetMetric_Avg ${comparisonSymbol} Threshold ?`;
                } else if (isProductMetric(currentMetric)) {
                  availableAggregations = [{ value: "avg", label: "Average" }];
                  detailedAggregationDescription = `Khi so sánh nhóm với Product Metric '${metricLabel}', Aggregation luôn là 'Average'. Hệ thống sẽ tính giá trị trung bình (thường là hàng ngày) của '${metricLabel}' cho đối tượng đang xét và so sánh với giá trị trung bình của '${metricLabel}' cho cả nhóm.`;
                  simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình (trong ${currentWindowDays} ngày) của Game này phải ${comparisonWord} ${percentageValue}% so với ${metricLabel} trung bình (trong ${currentWindowDays} ngày) của cả nhóm."
Các bước:
1. Tính ${metricLabel} trung bình của đối tượng: TargetProductMetric_Avg.
2. Tính ${metricLabel} trung bình của nhóm: GroupProductMetric_Avg.
3. Tính ngưỡng: Threshold = GroupProductMetric_Avg * (1 ${isAboveOperator ? "+" : "-"} (${percentageValue}/100)).
4. So sánh: TargetProductMetric_Avg ${comparisonSymbol} Threshold ?`;
                } else {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === condition.aggregation,
                  );
                  if (availableAggregations.length === 0)
                    availableAggregations = [{ value: "avg", label: "Average" }];
                }
              } else if (RANKING_OPERATORS.includes(currentOperatorValue)) {
                aggregationSelectDisabled = false; // User can choose aggregation for ranking
                const isTopOperator = currentOperatorValue.startsWith("top");
                const isPercentageOperator = currentOperatorValue.endsWith("%");
                const rankingOrder = isTopOperator ? "cao nhất" : "thấp nhất";
                const rankValue = condition.value;
                const rankUnit = isPercentageOperator ? "%" : "#";

                // Determine available aggregations based on metric type
                if (RATIO_METRICS.includes(currentMetric)) {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg" || opt.value === "total",
                  );
                } else if (VALUE_METRICS.includes(currentMetric)) {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg" || opt.value === "total",
                  );
                } else if (isProductMetric(currentMetric)) {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg",
                  );
                } else {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg" || opt.value === "total",
                  );
                }
                // Ensure a valid aggregation is selected, defaulting to 'avg' if current is invalid
                if (!availableAggregations.some((agg) => agg.value === condition.aggregation)) {
                  updateCondition(originalIndex, "aggregation", "avg");
                }

                const aggLabel =
                  availableAggregations
                    .find((a) => a.value === condition.aggregation)
                    ?.label.toLowerCase() || condition.aggregation;

                detailedAggregationDescription = `Xếp hạng đối tượng dựa trên '${metricLabel}' (tính theo '${aggLabel}', ${currentWindowDays} ngày). Hệ thống sẽ tính toán '${metricLabel}' cho tất cả các đối tượng trong nhóm, xếp hạng chúng, sau đó kiểm tra xem đối tượng hiện tại có nằm trong ${getOperatorLabel(currentOperatorValue)} ${rankValue}${rankUnit} (theo thứ tự ${rankingOrder}) hay không.`;

                simpleAggregationExample = `Ví dụ: Đối tượng này phải nằm trong ${getOperatorLabel(currentOperatorValue)} ${rankValue}${rankUnit} của nhóm, xét theo '${metricLabel}' (${aggLabel}, ${currentWindowDays} ngày) ${rankingOrder}. (${currentOperatorValue}_${condition.aggregation}_${currentMetric}_${currentWindowDays}d = ${rankValue})`;
              } else {
                // Not a group comparison or ranking operator
                aggregationSelectDisabled = false;
                if (RATIO_METRICS.includes(currentMetric)) {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg" || opt.value === "total",
                  );
                  detailedAggregationDescription = `Với metric tỷ lệ '${metricLabel}', bạn có thể chọn:
• **Average**: Sử dụng giá trị trung bình hàng ngày của '${metricLabel}' trong ${currentWindowDays} ngày qua.
• **Total**: Sử dụng giá trị tổng hợp của '${metricLabel}' trong ${currentWindowDays} ngày qua, phản ánh hiệu suất chung của metric đó trên toàn giai đoạn (ví dụ: CPI tổng thể = Tổng Spend / Tổng Installs của riêng đối tượng đó trong ${currentWindowDays} ngày).`;
                  if (condition.aggregation === "avg") {
                    simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình/ngày (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (avg_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
                  } else if (condition.aggregation === "total") {
                    simpleAggregationExample = `Ví dụ: "${metricLabel} tổng (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (total_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
                  } else {
                    simpleAggregationExample = `Chọn 'Average' hoặc 'Total' để xem ví dụ cụ thể.`;
                  }
                } else if (VALUE_METRICS.includes(currentMetric)) {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg" || opt.value === "total",
                  );
                  detailedAggregationDescription = `Với metric giá trị '${metricLabel}', bạn có thể chọn:
• **Average**: Sử dụng giá trị trung bình hàng ngày của '${metricLabel}' trong ${currentWindowDays} ngày qua.
• **Total**: Sử dụng tổng giá trị '${metricLabel}' tích lũy trong ${currentWindowDays} ngày qua.`;

                  const aggLabel = condition.aggregation === "avg" ? "trung bình/ngày" : "tổng";
                  const aggPrefix = condition.aggregation === "avg" ? "avg" : "total";
                  simpleAggregationExample = `Ví dụ: "${metricLabel} ${aggLabel} (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (${aggPrefix}_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
                } else if (isProductMetric(currentMetric)) {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg",
                  );
                  detailedAggregationDescription = `Với Product Metric '${metricLabel}', chỉ Aggregation 'Average' được hỗ trợ. Hệ thống sẽ tính giá trị trung bình của metric (thường là hàng ngày nếu có ý nghĩa) trong ${currentWindowDays} ngày.`;
                  if (condition.aggregation === "avg") {
                    simpleAggregationExample = `Ví dụ: "${metricLabel} trung bình (${currentWindowDays} ngày) của đối tượng này ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (avg_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
                  } else {
                    // Nếu aggregation hiện tại không phải 'avg', ví dụ 'total' từ trước, hiển thị thông báo chung.
                    simpleAggregationExample = `Ví dụ khi chọn 'Average': "${metricLabel} trung bình (${currentWindowDays} ngày) ${getOperatorLabel(currentOperatorValue)} ${condition.value}." (avg_${currentMetric}_${currentWindowDays}d ${getOperatorSymbol(currentOperatorValue)} ${condition.value}).`;
                    // Cân nhắc reset: updateCondition(originalIndex, "aggregation", "avg") nếu muốn tự động chuyển.
                  }
                } else {
                  availableAggregations = CreateRuleConst.aggregation.filter(
                    (opt) => opt.value === "avg" || opt.value === "total",
                  );
                }
              }

              const Row = ({
                index: rowIndex,
                style,
              }: {
                index: number;
                style: React.CSSProperties;
              }) => {
                const app = filteredApps[rowIndex];
                return (
                  <div style={style}>
                    <CommandItem
                      key={app}
                      value={app}
                      onSelect={(currentValue) => {
                        updateGameValue(originalIndex, "gameId", currentValue);
                        setOpenAppSelect(null);
                      }}
                    >
                      <CheckIcon
                        className={cn("mr-2 h-4 w-4", gameId === app ? "opacity-100" : "opacity-0")}
                      />
                      {app}
                    </CommandItem>
                  </div>
                );
              };

              return (
                <div key={originalIndex} className="relative space-y-3 rounded-md border p-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveCondition(originalIndex)}
                    className="text-muted-foreground hover:text-destructive absolute top-2 right-2"
                    aria-label="Remove condition"
                  >
                    <XIcon className="h-4 w-4" />
                  </Button>

                  <div className="grid grid-cols-1 items-start gap-y-4 lg:grid-cols-[minmax(0,_1fr)_auto] lg:gap-x-4">
                    {/* Column 1: Inputs */}
                    <div className="space-y-4">
                      <Label>
                        {groupLabel} Condition #{groupIndex + 1}
                      </Label>

                      {/* ROW 1: Metric, Operator, Value */}
                      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
                        <div>
                          <Label>Metric</Label>
                          <Select
                            value={condition.metric}
                            onValueChange={(value) => {
                              updateCondition(originalIndex, "metric", value);
                              if (!isProductMetric(value)) {
                                updateCondition(originalIndex, "game", null);
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select metric" />
                            </SelectTrigger>
                            <SelectContent>
                              {CreateRuleConst.metrics
                                .filter((group) => group.label !== "Product")
                                .map((group, groupIdx) => (
                                  <SelectGroup key={groupIdx}>
                                    <SelectLabel>{group.label}</SelectLabel>
                                    {group.options.map((metric) => (
                                      <SelectItem
                                        key={metric.value}
                                        value={metric.value}
                                        disabled={metric.disabled}
                                      >
                                        {metric.label}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Operator</Label>
                          <Select
                            value={condition.operator}
                            onValueChange={(value) => {
                              updateCondition(originalIndex, "operator", value);
                              if (isGroupOperation(value)) {
                                const currentValue = condition.value;
                                updateCondition(
                                  originalIndex,
                                  "value",
                                  Math.abs(Number(currentValue)),
                                );
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select operator" />
                            </SelectTrigger>
                            <SelectContent>
                              {CreateRuleConst.operators.map((group) => {
                                if (isProductMetric(condition.metric)) {
                                  if (group.label === "Basic Comparison") {
                                    const basicOperators = group.options.filter((op) =>
                                      [">", "<", ">=", "<=", "==", "!="].includes(op.value),
                                    );
                                    if (basicOperators.length === 0) return null;
                                    return (
                                      <SelectGroup key={group.label}>
                                        <SelectLabel>{group.label}</SelectLabel>
                                        {basicOperators.map((op) => (
                                          <SelectItem key={op.value} value={op.value}>
                                            {op.label}
                                          </SelectItem>
                                        ))}
                                      </SelectGroup>
                                    );
                                  }
                                  return null;
                                } else {
                                  const filteredOptions = group.options.filter(
                                    (op) => !op.value.startsWith("product_"),
                                  );
                                  if (filteredOptions.length === 0) {
                                    return null;
                                  }
                                  return (
                                    <SelectGroup key={group.label}>
                                      <SelectLabel>{group.label}</SelectLabel>
                                      {filteredOptions.map((op) => {
                                        let isDisabled = false;
                                        if (
                                          RATIO_METRICS.includes(condition.metric) &&
                                          (op.value === "%_avg_above" || op.value === "%_avg_below")
                                        ) {
                                          isDisabled = true;
                                        }
                                        if (
                                          VALUE_METRICS.includes(condition.metric) &&
                                          (op.value === "%_total_above" ||
                                            op.value === "%_total_below")
                                        ) {
                                          isDisabled = true;
                                        }
                                        return (
                                          <SelectItem
                                            key={op.value}
                                            value={op.value}
                                            disabled={isDisabled}
                                          >
                                            {op.label}
                                          </SelectItem>
                                        );
                                      })}
                                    </SelectGroup>
                                  );
                                }
                              })}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Value</Label>
                          <div className="mt-1 flex items-center gap-2">
                            <Input
                              type="number"
                              value={condition.value}
                              min="0"
                              step={1}
                              onChange={(e) => {
                                const value = e.target.value;
                                const regex = /^-?\d*\.?\d{0,2}$/;

                                if (value === "" || regex.test(value)) {
                                  updateCondition(
                                    originalIndex,
                                    "value",
                                    value === "" ? "" : Number(value),
                                  );
                                }
                              }}
                              onBlur={(e) => {
                                // Format to 2 decimal places on blur if there's a value
                                const value = e.target.value;
                                if (value && !isNaN(Number(value))) {
                                  const numValue = isGroupOperation(condition.operator)
                                    ? Math.abs(Number(value))
                                    : Number(value);
                                  const formattedValue = numValue.toFixed(2);
                                  updateCondition(originalIndex, "value", Number(formattedValue));
                                  // Force input to show formatted value
                                  e.target.value = formattedValue;
                                } else {
                                  updateCondition(originalIndex, "value", 0);
                                }
                              }}
                              placeholder="Value"
                            />
                            <span
                              className="border-input flex h-9 w-[80px] min-w-0 items-center rounded-md border px-2 py-2"
                              aria-disabled="true"
                            >
                              {isShowingPercentageValue(condition.metric, condition.operator) ? "%" : "Value"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* ROW 2: Window Days, Aggregation - AND Game Fields if Product Metric */}
                      <div
                        className={`grid grid-cols-1 ${isProductMetric(condition.metric) ? "md:grid-cols-3" : "md:grid-cols-2"} items-start gap-4`}
                      >
                        <div>
                          <Label>Window Days</Label>
                          <Select
                            value={condition.window_days?.toString() || "7"}
                            onValueChange={(value) =>
                              updateCondition(originalIndex, "window_days", Number(value))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select window days" />
                            </SelectTrigger>
                            <SelectContent>
                              {CreateRuleConst.windowDays.map((option) => (
                                <SelectItem key={option.value} value={option.value.toString()}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Aggregation</Label>
                          <Select
                            value={condition.aggregation || "avg"}
                            onValueChange={(value) =>
                              updateCondition(originalIndex, "aggregation", value)
                            }
                            disabled={aggregationSelectDisabled}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select aggregation" />
                            </SelectTrigger>
                            <SelectContent>
                              {availableAggregations.map((aggOption) => (
                                <SelectItem
                                  key={aggOption.value}
                                  value={aggOption.value}
                                  disabled={
                                    isProductMetric(currentMetric) &&
                                    aggOption.value !== "avg" &&
                                    !GROUP_COMPARISON_OPERATORS.includes(currentOperatorValue) &&
                                    !RANKING_OPERATORS.includes(currentOperatorValue)
                                  }
                                >
                                  {aggOption.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {isProductMetric(condition.metric) && (
                          <>
                            <div>
                              <Label>Game ID</Label>
                              <Popover
                                open={openAppSelect === originalIndex}
                                onOpenChange={(open) =>
                                  setOpenAppSelect(open ? originalIndex : null)
                                }
                              >
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openAppSelect === originalIndex}
                                    className="w-full justify-between"
                                  >
                                    {gameId || "Select an app..."}
                                    <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                  className="w-[200px] p-0"
                                  align="start"
                                  onPointerDownOutside={(e) => e.preventDefault()}
                                >
                                  <Command>
                                    <CommandInput
                                      placeholder="Search app..."
                                      value={searchValue}
                                      onValueChange={setSearchValue}
                                    />
                                    <CommandList>
                                      <CommandEmpty>No app found.</CommandEmpty>
                                      <CommandGroup>
                                        <div onWheel={(e) => e.stopPropagation()}>
                                          <List
                                            height={Math.min(
                                              filteredApps.length * ITEM_HEIGHT,
                                              VISIBLE_COUNT * ITEM_HEIGHT,
                                            )}
                                            itemCount={filteredApps.length}
                                            itemSize={ITEM_HEIGHT}
                                            width={200}
                                          >
                                            {Row}
                                          </List>
                                        </div>
                                      </CommandGroup>
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                              {validationErrors?.[`game_id_${originalIndex}`] && (
                                <p className="mt-1 text-sm text-red-500">
                                  {validationErrors[`game_id_${originalIndex}`]}
                                </p>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {isProductMetric(condition.metric) && (
                        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                          <div>
                            <Label>Platform</Label>
                            <Select
                              value={platform}
                              onValueChange={(value) =>
                                updateGameValue(originalIndex, "platform", value)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select platform" />
                              </SelectTrigger>
                              <SelectContent>
                                {PLATFORMS.map((p) => (
                                  <SelectItem key={p.value} value={p.value}>
                                    {p.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {validationErrors?.[`platform_${originalIndex}`] && (
                              <p className="mt-1 text-sm text-red-500">
                                {validationErrors[`platform_${originalIndex}`]}
                              </p>
                            )}
                          </div>
                          <div>
                            <Label>Country</Label>
                            <Input
                              value={country}
                              onChange={(e) =>
                                updateGameValue(originalIndex, "country", e.target.value)
                              }
                              placeholder="Enter country code"
                            />
                            {validationErrors?.[`country_${originalIndex}`] && (
                              <p className="mt-1 text-sm text-red-500">
                                {validationErrors[`country_${originalIndex}`]}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {/* Column 2: Popover */}
                    <div className="flex justify-end lg:justify-start lg:pt-5">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="ml-auto flex h-auto items-center gap-1 p-1 text-blue-600 hover:text-blue-700"
                          >
                            <HelpCircleIcon className="h-4 w-4" />
                            <span>Giải thích & Ví dụ</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="max-h-[80vh] w-80 space-y-3 overflow-y-auto rounded-lg border border-gray-200 bg-white p-4 shadow-xl sm:w-96 md:w-[500px] lg:w-[600px] dark:border-gray-700 dark:bg-gray-800">
                          {detailedAggregationDescription && (
                            <div>
                              <h4 className="mb-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                Cách hoạt động:
                              </h4>
                              <p className="text-xs whitespace-pre-line text-gray-600 dark:text-gray-400">
                                {detailedAggregationDescription}
                              </p>
                            </div>
                          )}
                          {simpleAggregationExample && (
                            <div>
                              <h4 className="mt-2 mb-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                Ví dụ:
                              </h4>
                              <p className="text-xs whitespace-pre-line text-gray-600 italic dark:text-gray-400">
                                {simpleAggregationExample}
                              </p>
                            </div>
                          )}
                          {!detailedAggregationDescription && !simpleAggregationExample && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Không có giải thích chi tiết cho lựa chọn này.
                            </p>
                          )}
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Source Conditions Block */}
      {renderConditionGroup("src", "Source", sourceConditions)}

      {/* Destination Conditions Block */}
      {renderConditionGroup("dst", "Destination", destinationConditions)}

      {validationErrors?.conditions && (
        <p className="mt-2 text-sm text-red-500">{validationErrors.conditions}</p>
      )}
    </div>
  );
}
