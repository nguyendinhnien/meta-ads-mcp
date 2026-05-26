import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";

import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  InfoIcon,
  Loader2Icon,
  Maximize2Icon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SparklesIcon,
  SettingsIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  XIcon,
} from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { MultiSelect } from "@/components/ui/multi-select";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import {
  type AnalyzerCampaignSuggestion,
  type DashboardFilters,
  type GenerateInsightResponseDto,
  type InsightCardSeverity,
  type InsightCardV1,
  type InsightRunListItem,
  type InsightRunCacheMeta,
  buildUaDashboardRequest,
  buildUaPerformanceRequest,
  useDashboardApi,
} from "@/lib/hooks/use-api-smart-dashboard";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import type {
  UaDashboardPerformanceDailyResponseDto,
  UaDashboardPerformanceDetailResponseDto,
  UaPerformanceEntityDto,
} from "@/lib/type-dashboard";
import { cn } from "@/lib/utils";

import { useKeys } from "@/providers/keys-provider";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import { useAgentScope } from "@/features/global-chat/lib/use-agent-scope";
import {
  buildInsightCacheKey,
  type InsightCacheEntry,
  type InsightStatus,
} from "@/features/smart-dashboard/hooks/use-card-insight";
import {
  buildSuggestionTrackingMeta,
  trackSuggestionUsageEvent,
} from "@/features/smart-dashboard/lib/suggestion-tracking";
import type { SmartDashboardAdAccountResolution } from "../scope-resolution";

import { BulkEdit } from "@/components/layout/pages/campaigns/bulk-edit";

import {
  getActionsForDate,
  hasActionsForDate,
} from "@/components/layout/pages/dashboard/utils/action-utils";
import {
  formatPageCurrency,
  formatPageNumber,
  formatPagePercentage,
} from "@/components/layout/pages/dashboard/utils/format-utils";

import { AdjustCreativeDialog } from "@/components/layout/pages/dashboard/AdjustCreativeDialog";
import { BreakdownDialog } from "@/components/layout/pages/dashboard/CreativeAnalysis.breakdown";
import PaginationComponent from "@/components/layout/pages/dashboard/PaginationComponent";
import {
  CPI_ALL_COLS,
  ColumnPicker,
  CpiMetricCells,
  CpiMetricHeaders,
  DEFAULT_CPI_VISIBLE,
  DEFAULT_ROAS_VISIBLE,
  ROAS_ALL_COLS,
  ResizableNameHeader,
  RoasMetricCells,
  RoasMetricHeaders,
  RowExpandedButton,
  type SortState,
  TruncatedText,
} from "@/components/layout/pages/dashboard/PerformanceDetails.table";
import {
  GroupDetailsDialog,
  GroupedRow,
  RowGroupingManager,
} from "@/components/layout/pages/dashboard/RowGroupingManager";
import { loadLS, saveLS } from "@/components/layout/pages/dashboard/local-storage";
import { MarkdownRenderer } from "@/components/custom/markdown-renderer";

type MetricPreset = "cpi" | "roas";
type ViewType = "ad" | "adset" | "campaign";

function normalizeFilterValue(value?: string | string[]): string {
  if (!value) return "all";
  if (Array.isArray(value)) return value.join(",");
  return value;
}

function toIsoDate(value: Date | undefined): string {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}

function formatInsightElapsedTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  if (hours > 0) {
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
  }
  return [minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function getInsightHistoryDateRange(now = new Date()): { dateFrom: string; dateTo: string } {
  const dateTo = new Date(now);
  const dateFrom = new Date(now);
  dateFrom.setDate(dateFrom.getDate() - 6);
  return {
    dateFrom: toIsoDate(dateFrom),
    dateTo: toIsoDate(dateTo),
  };
}

function formatInsightRunTime(run: InsightRunListItem): string {
  const timestamp = run.completed_at || run.created_at;
  if (!timestamp) return run.business_date;
  return new Date(timestamp).toLocaleString();
}

function formatInsightRunScope(run: InsightRunListItem): string {
  return [
    run.game,
    run.geo,
    run.platform,
    run.view_type,
    run.metric_preset?.toUpperCase(),
    `${run.date_from} to ${run.date_to}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function isFreshInsightCacheEntry(entry: InsightCacheEntry): boolean {
  const updatedAt = Date.parse(entry.updatedAt);
  return Number.isFinite(updatedAt) && Date.now() - updatedAt <= INSIGHT_CACHE_TTL_MS;
}

const insightInlineMarkdownComponents: Components = {
  p: ({ children }) => <>{children}</>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 text-[0.85em] font-medium">{children}</code>
  ),
};

function InsightInlineMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      allowedElements={["p", "strong", "em", "code"]}
      unwrapDisallowed
      components={insightInlineMarkdownComponents}
    >
      {content}
    </ReactMarkdown>
  );
}

// Helper: Generate a storage key per (instanceId + viewType + metricPreset only - NOT page)
function generateGroupStorageKey(viewType: ViewType, instanceId: string) {
  // Persist groups by instance + level only (not by metric preset)
  return ["creative_groups", instanceId, viewType].join("::");
}

const DateCellWithAction = ({ date }: { date: string }) => {
  const hasActions = hasActionsForDate(date);
  const actions = getActionsForDate(date);

  if (!hasActions) return <span>{date}</span>;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex cursor-help items-center gap-1">
            {date}
            <div className="relative h-3 w-3">
              <div className="bg-primary absolute top-0 left-0 h-full w-[1px]" />
              <div className="bg-primary absolute top-[2px] left-[1px] h-[6px] w-[7px] rounded-sm" />
            </div>
          </span>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          <div className="text-primary mb-1 text-xs font-medium">UA Actions</div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-xs">
              • {action.action}
            </div>
          ))}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

interface PerformanceDetailsProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
  instanceId?: string;
  displayName?: string;
  surface?: "combined" | "analysis" | "insight";
  autoRunInsight?: boolean;
  onClone?: (instanceId: string) => void;
  onDelete?: (instanceId: string) => void;
  onRename?: (instanceId: string, nextName: string) => void;
  canDelete?: boolean;
  canClone?: boolean;
  // Multi-select chip state, lifted up to SmartDashboardPage so it persists
  // per card across re-mounts. `selectedAdAccountIds` narrows the BE
  // aggregation; empty/full list = scan_all over every accessible account.
  availableAdAccounts?: Array<{ id: string; name: string }>;
  adAccountResolution?: SmartDashboardAdAccountResolution;
  selectedAdAccountIds?: string[];
  onAdAccountsChange?: (ids: string[]) => void;
}

const CREATIVE_VIEW_LS_KEY = "creative_analysis_view_v1";
const INSIGHT_AGENT_ID = "daily_ua_manager";
const INSIGHT_TOP_ROWS = 10;
const INSIGHT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CAMPAIGN_SUGGESTION_DRAFT_PREFIX = "campaign_creator_suggestions";

type SortOrder = "asc" | "desc" | null;

function formatInsightCardNumber(value: number | null | undefined): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "-";
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");
}

function formatInsightCardCurrency(value: number | null | undefined): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

function formatInsightCardCount(value: number | null | undefined): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

function formatInsightMetricValue(
  metric: InsightCardV1["summary"]["primary_metric"],
  value: number | null | undefined,
): string {
  if (metric === "cpi") return formatInsightCardCurrency(value);
  return formatInsightCardNumber(value);
}

function formatInsightCardStatus(
  value: string,
  metric?: InsightCardV1["summary"]["primary_metric"],
): string {
  if (metric === "cpi") {
    if (value === "above_target") return "Above Cap";
    if (value === "below_target") return "Below Cap";
    if (value === "on_target") return "On Cap";
  }
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const STRUCTURED_INSIGHT_METADATA_PATTERN = /\[(?:adset|campaign|ad):[^\]]+\]/gi;

type InsightSectionItem = NonNullable<InsightCardV1["sections"]>[number]["items"][number];

function getInsightItemDisplay(item: InsightSectionItem) {
  const metadata: string[] = [];
  const text = String(item.text || "")
    .replace(STRUCTURED_INSIGHT_METADATA_PATTERN, (match) => {
      metadata.push(match);
      return " ";
    })
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();

  return {
    text: text || item.text,
    technicalHint: metadata.join(" "),
  };
}

function formatSuggestionBatchName(value: string | null | undefined): string {
  const label = String(value || "").trim();
  if (!label) return "";
  if (/^[A-Z0-9_]+$/.test(label) && label.includes("_")) {
    const sentence = label.toLowerCase().replace(/_/g, " ");
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }
  return label;
}

function formatSuggestionTechnicalHint(suggestion: AnalyzerCampaignSuggestion): string | undefined {
  const sourceSummary = [
    suggestion.sourceAdsetId ? `Adset ${suggestion.sourceAdsetId}` : "",
    suggestion.sourceCampaignId ? `Campaign ${suggestion.sourceCampaignId}` : "",
  ].filter(Boolean);
  const trigger = suggestion.trigger;
  const lines = [
    sourceSummary.length > 0 ? sourceSummary.join(" · ") : "",
    suggestion.suggestionId ? `Suggestion: ${suggestion.suggestionId}` : "",
    suggestion.sourceLevel ? `Source level: ${suggestion.sourceLevel}` : "",
    suggestion.sourceAdAccountId ? `Ad account: ${suggestion.sourceAdAccountId}` : "",
    suggestion.sourceAdIds.length > 0
      ? `Source ads: ${suggestion.sourceAdIds.join(", ")}`
      : "Source ads: all ads from adset",
    suggestion.target?.targetAdsetId ? `Target adset: ${suggestion.target.targetAdsetId}` : "",
    suggestion.batchName ? `Batch: ${suggestion.batchName}` : "",
    suggestion.reason ? `Reason: ${suggestion.reason}` : "",
    trigger?.code ? `Trigger: ${trigger.code}${trigger.label ? ` - ${trigger.label}` : ""}` : "",
    trigger?.severity ? `Trigger severity: ${trigger.severity}` : "",
    trigger?.evidence ? `Evidence: ${trigger.evidence}` : "",
  ].filter(Boolean);
  return lines.length > 0 ? lines.join("\n") : undefined;
}

function insightSeverityClass(severity: InsightCardSeverity | undefined): string {
  if (severity === "positive") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (severity === "warning") return "border-amber-200 bg-amber-50 text-amber-700";
  if (severity === "critical") return "border-red-200 bg-red-50 text-red-700";
  return "border-border bg-muted text-muted-foreground";
}

type LegacyInsightSection = {
  type?: string;
  title?: string;
  severity?: InsightCardSeverity;
  items?: Array<{
    label?: string;
    text?: string;
  }>;
};

const SECTION_TITLES: Record<string, string> = {
  situation: "Situation",
  diagnosis: "Diagnosis",
  risk: "Risk",
  recommendation: "Recommendation",
  note: "Notes",
};

function isSuggestionSourceResolved(suggestion: AnalyzerCampaignSuggestion): boolean {
  const sourceAdsetId = String(suggestion.sourceAdsetId || "").trim();
  const sourceCampaignId = String(suggestion.sourceCampaignId || "").trim();
  return Boolean(sourceAdsetId) && (!sourceCampaignId || sourceAdsetId !== sourceCampaignId);
}

function normalizeInsightCard(raw: InsightCardV1 | null | undefined): InsightCardV1 | null {
  if (!raw) return null;
  const card = raw as InsightCardV1 & { sections?: LegacyInsightSection[] };
  const situation = Array.isArray(card.situation) ? card.situation : [];
  const opportunities = Array.isArray(card.opportunities) ? card.opportunities : [];
  const actions = Array.isArray(card.actions) ? card.actions : [];

  if (situation.length > 0 || opportunities.length > 0 || actions.length > 0) {
    return {
      ...card,
      situation,
      opportunities,
      actions,
    };
  }

  const sections = Array.isArray(card.sections) ? card.sections : [];
  if (sections.length === 0) {
    return {
      ...card,
      situation: [],
      opportunities: [],
      actions: [],
    };
  }

  const fallbackSituation = sections
    .filter((section) => section.type === "situation")
    .flatMap((section, sectionIndex) =>
      (section.items ?? [])
        .map((item, itemIndex) => {
          const text = String(item.text ?? "").trim();
          if (!text) return null;
          return {
            label: String(item.label ?? section.title ?? `S${sectionIndex + 1}.${itemIndex + 1}`),
            severity: section.severity ?? "neutral",
            text,
          };
        })
        .filter(Boolean),
    ) as InsightCardV1["situation"];

  return {
    ...card,
    situation: fallbackSituation,
    opportunities: [],
    actions: [],
  };
}

function InsightCardView({
  card,
  contentOnly = false,
}: {
  card: InsightCardV1;
  contentOnly?: boolean;
}) {
  const normalizedCard = normalizeInsightCard(card);
  if (!normalizedCard) return null;
  const situation = normalizedCard.situation ?? [];
  const opportunities = normalizedCard.opportunities ?? [];
  const actions = normalizedCard.actions ?? [];
  const sections = Array.isArray(normalizedCard.sections) ? normalizedCard.sections : [];
  const hasCanonicalSections = sections.length > 0;
  const metricLabel = card.summary.primary_metric.toUpperCase();
  const summarySeverity =
    normalizedCard.summary.status === "above_target"
      ? "warning"
      : normalizedCard.summary.status === "below_target"
        ? "positive"
        : "neutral";
  const deltaLabel =
    typeof normalizedCard.summary.delta_pct === "number"
      ? `${normalizedCard.summary.delta_pct > 0 ? "+" : ""}${formatInsightCardNumber(
          normalizedCard.summary.delta_pct,
        )}% vs cap`
      : "";
  const scopeItems = [
    normalizedCard.scope.game,
    normalizedCard.scope.geo,
    normalizedCard.scope.platform,
    normalizedCard.scope.analysis_lens === "all" ? "All lenses" : normalizedCard.scope.view_type,
    normalizedCard.scope.metric_preset.toUpperCase(),
    `${normalizedCard.scope.date_from} to ${normalizedCard.scope.date_to}`,
  ].filter(Boolean);

  return (
    <div className={cn("space-y-3", !contentOnly && "rounded-lg border bg-background p-3")}>
      {!contentOnly && (
        <>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
            <div className="min-w-0 rounded-md border border-border/70 bg-muted/20 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-muted-foreground text-[11px] font-medium uppercase">
                    Insight card
                  </p>
                  <h3 className="mt-1 text-base leading-6 font-semibold">{normalizedCard.title}</h3>
                </div>
                {normalizedCard.scope.analysis_lens === "all" && (
                  <Badge variant="secondary" className="h-5 shrink-0">
                    All lenses
                  </Badge>
                )}
              </div>
            </div>
            <div className="rounded-md border border-border/70 bg-muted/20 p-3">
              <p className="text-muted-foreground text-[11px] font-medium uppercase">Scope</p>
              <p className="mt-1 text-sm leading-5 font-medium">{scopeItems.join(" · ")}</p>
              <Badge
                variant="secondary"
                className={cn("mt-3 h-6 border", insightSeverityClass(summarySeverity))}
              >
                {formatInsightCardStatus(
                  normalizedCard.summary.status,
                  normalizedCard.summary.primary_metric,
                )}
              </Badge>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <div
              className={cn(
                "rounded-md border p-3",
                summarySeverity === "positive" && "border-emerald-200 bg-emerald-50/70",
                summarySeverity === "warning" && "border-amber-200 bg-amber-50/70",
                summarySeverity === "neutral" && "border-border bg-muted/30",
              )}
            >
              <p className="text-muted-foreground text-xs">Primary metric</p>
              <p className="mt-1 text-lg leading-6 font-semibold">
                {metricLabel}{" "}
                {formatInsightMetricValue(
                  normalizedCard.summary.primary_metric,
                  normalizedCard.summary.value,
                )}
              </p>
              {deltaLabel && <p className="mt-1 text-xs text-muted-foreground">{deltaLabel}</p>}
            </div>
            <div className="rounded-md border border-border/70 bg-muted/20 p-3">
              <p className="text-muted-foreground text-xs">Target cap</p>
              <p className="mt-1 text-sm font-semibold">
                Cap{" "}
                {formatInsightMetricValue(
                  normalizedCard.summary.primary_metric,
                  normalizedCard.summary.benchmark,
                )}
              </p>
            </div>
            <div className="rounded-md border border-border/70 bg-muted/20 p-3">
              <p className="text-muted-foreground text-xs">Volume</p>
              <p className="mt-1 text-sm font-semibold">
                {formatInsightCardCurrency(normalizedCard.summary.spend)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Spend</p>
            </div>
            <div className="rounded-md border border-border/70 bg-muted/20 p-3">
              <p className="text-muted-foreground text-xs">Evidence</p>
              <p className="mt-1 text-sm font-semibold">
                {formatInsightCardCount(normalizedCard.summary.installs)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Installs</p>
            </div>
          </div>
        </>
      )}

      {hasCanonicalSections && (
        <ol
          aria-label="Insight sections"
          className="overflow-hidden rounded-lg border border-border/70 bg-background"
        >
          {sections.map((section, sectionIndex) => {
            const title = section.title || SECTION_TITLES[section.type] || "Insight";
            const items = Array.isArray(section.items) ? section.items : [];
            const isActionSection =
              section.type === "recommendation" || /action|recommend/i.test(title);
            if (items.length === 0) return null;
            return (
              <li
                key={`${section.type}:${title}:${sectionIndex}`}
                aria-label={`Insight section ${sectionIndex + 1}: ${title}`}
                className="grid gap-2.5 border-b border-border/60 px-3 py-3 last:border-b-0 md:grid-cols-[132px_minmax(0,1fr)] md:gap-4"
              >
                <div className="min-w-0">
                  <p className="text-muted-foreground text-[11px] font-medium uppercase">
                    {SECTION_TITLES[section.type] || section.type || "Insight"}
                  </p>
                  <p className="mt-0.5 text-sm leading-5 font-semibold">{title}</p>
                  {!contentOnly && (
                    <Badge
                      variant="outline"
                      className={cn("mt-1.5 h-5 border", insightSeverityClass(section.severity))}
                    >
                      {section.severity || "neutral"}
                    </Badge>
                  )}
                </div>
                <div className="grid gap-1.5">
                  {isActionSection ? (
                    <div className="overflow-x-auto rounded-md bg-muted/20">
                      <Table aria-label="Recommended actions">
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="h-7 w-28 px-2 py-1 text-[11px]">Action</TableHead>
                            <TableHead className="h-7 px-2 py-1 text-[11px]">
                              Recommendation
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((item, itemIndex) => {
                            const itemDisplay = getInsightItemDisplay(item);
                            return (
                              <TableRow
                                key={`${section.type}:${item.label ?? itemIndex}:${item.text}`}
                                title={itemDisplay.technicalHint || undefined}
                                className="hover:bg-muted/40"
                              >
                                <TableCell className="w-28 px-2 py-1.5 align-top">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "h-5 border bg-background",
                                      insightSeverityClass(section.severity),
                                    )}
                                  >
                                    {item.label || item.action || "Action"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="px-2 py-1.5 text-sm leading-5">
                                  <InsightInlineMarkdown content={itemDisplay.text} />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    items.map((item, itemIndex) => {
                      const itemDisplay = getInsightItemDisplay(item);
                      return (
                        <div
                          key={`${section.type}:${item.label ?? itemIndex}:${item.text}`}
                          className={cn(
                            "rounded-md px-2.5 py-2",
                            itemIndex === 0 ? "bg-muted/30" : "bg-muted/15",
                          )}
                          title={itemDisplay.technicalHint || undefined}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            {item.label && (
                              <Badge
                                variant="outline"
                                className={cn(
                                  "h-5 border bg-background",
                                  insightSeverityClass(section.severity),
                                )}
                              >
                                {item.label}
                              </Badge>
                            )}
                            {item.action && (
                              <Badge variant="secondary" className="h-5">
                                {formatInsightCardStatus(item.action)}
                              </Badge>
                            )}
                          </div>
                          <p
                            className={cn(
                              "text-sm leading-5",
                              item.label || item.action ? "mt-1.5" : "",
                            )}
                          >
                            <InsightInlineMarkdown content={itemDisplay.text} />
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {!hasCanonicalSections && situation.length > 0 && (
        <div className="rounded-md border bg-muted/15 p-3">
          <p className="text-muted-foreground text-[11px] font-medium uppercase">Situation</p>
          <div className="mt-3 grid gap-2">
            {situation.map((item) => (
              <div
                key={`${item.label}:${item.text}`}
                className="rounded-md border border-border/70 bg-background p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn("h-5 border", insightSeverityClass(item.severity))}
                  >
                    {item.label}
                  </Badge>
                </div>
                <p className="mt-2 text-sm">
                  <InsightInlineMarkdown content={item.text} />
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!hasCanonicalSections && opportunities.length > 0 && (
        <div className="rounded-md border bg-muted/15 p-3">
          <p className="text-muted-foreground text-[11px] font-medium uppercase">Create New</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {opportunities.map((opportunity) => (
              <div
                key={`${opportunity.trigger.code}:${opportunity.title}`}
                className="rounded-md border border-border/70 bg-background p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={cn("h-5 border", insightSeverityClass(opportunity.trigger.severity))}
                  >
                    {opportunity.trigger.code}
                  </Badge>
                  <span className="text-sm font-medium">{opportunity.title}</span>
                </div>
                <div className="text-muted-foreground mt-2 grid gap-1 text-xs">
                  {opportunity.creative && <span>Creative: {opportunity.creative}</span>}
                  {opportunity.target_audience && <span>TA: {opportunity.target_audience}</span>}
                  {opportunity.launch && <span>Launch: {opportunity.launch}</span>}
                </div>
                <p className="mt-2 text-sm">
                  <InsightInlineMarkdown content={opportunity.rationale} />
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!hasCanonicalSections && actions.length > 0 && (
        <div className="rounded-md border bg-muted/15 p-3">
          <p className="text-muted-foreground text-[11px] font-medium uppercase">Actions</p>
          <div className="mt-3 overflow-x-auto rounded-md border bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Entity</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>{metricLabel}</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Do this</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {actions.map((action) => (
                  <TableRow
                    key={`${action.entity_type}:${action.entity_id ?? action.entity_name}:${action.action}`}
                  >
                    <TableCell className="min-w-48 font-medium">{action.entity_name}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("border", insightSeverityClass(action.severity))}
                      >
                        {formatInsightCardStatus(action.action)}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatInsightCardNumber(action.metric_value)}</TableCell>
                    <TableCell className="min-w-64 text-sm">
                      <InsightInlineMarkdown content={action.driver} />
                    </TableCell>
                    <TableCell className="min-w-64 text-sm">
                      <InsightInlineMarkdown content={action.recommendation} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {normalizedCard.notes && normalizedCard.notes.length > 0 && (
        <div className="text-muted-foreground space-y-1 rounded-md border border-dashed bg-muted/10 p-3 text-xs">
          {normalizedCard.notes.map((note) => (
            <p key={note}>
              <InsightInlineMarkdown content={note} />
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// Hook for managing sort state with localStorage by instanceId and metricPreset
const useSortState = (
  storageKey: string,
  instanceId: string,
  metricPreset: MetricPreset,
): [SortState, (column: string) => void] => {
  const defaultColumn = metricPreset === "cpi" ? "spend_cpi" : "spend_roas";
  const [sortState, setSortState] = useState<SortState>({ column: defaultColumn, order: "desc" });

  // Load from localStorage on mount and when metricPreset changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`${storageKey}_${instanceId}_${metricPreset}`);
      if (saved) {
        try {
          setSortState(JSON.parse(saved));
        } catch {
          setSortState({ column: defaultColumn, order: "desc" });
        }
      } else {
        setSortState({ column: defaultColumn, order: "desc" });
      }
    }
  }, [storageKey, instanceId, metricPreset, defaultColumn]);

  const handleSort = (column: string) => {
    setSortState((prev) => {
      let newOrder: SortOrder = null;

      // If clicking the same column, cycle through: desc -> asc -> null
      if (prev.column === column) {
        if (prev.order === "desc") {
          newOrder = "asc";
        } else if (prev.order === "asc") {
          newOrder = null;
        } else {
          newOrder = "desc";
        }
      } else {
        // Clicking a new column, start with descending
        newOrder = "desc";
      }

      const newState = { column: newOrder ? column : null, order: newOrder };

      // Save to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(
          `${storageKey}_${instanceId}_${metricPreset}`,
          JSON.stringify(newState),
        );
      }

      return newState;
    });
  };

  return [sortState, handleSort];
};

// Sortable column header component
const SortableColumnHeader = ({
  label,
  column,
  sortState,
  onSort,
  className,
  style,
}: {
  label: string;
  column: string;
  sortState: SortState;
  onSort: (column: string) => void;
  className?: string;
  style?: React.CSSProperties;
}) => {
  const isActive = sortState.column === column;

  return (
    <TableHead
      onClick={() => onSort(column)}
      className={cn("hover:bg-muted cursor-pointer transition-colors select-none", className)}
      style={style}
    >
      <div className="flex items-center gap-2">
        <span>{label}</span>
        {!isActive && <ArrowUpDownIcon className="text-muted-foreground h-4 w-4" />}
        {isActive && sortState.order === "asc" && <ArrowUpIcon className="text-primary h-4 w-4" />}
        {isActive && sortState.order === "desc" && (
          <ArrowDownIcon className="text-primary h-4 w-4" />
        )}
      </div>
    </TableHead>
  );
};

export const formatCurrency = (num: number | null | undefined) => {
  if (num == undefined && num == null) return "-";
  return formatPageCurrency(num);
};
export const formatPercent = (num: number | null | undefined) => {
  if (num == undefined && num == null) return "-";
  return formatPagePercentage(num);
};
export const formatNumber = (num: number | null | undefined) => {
  if (num == undefined && num == null) return "-";
  return formatPageNumber(num);
};

const CreativeAnalysis = ({
  filters,
  dateRange,
  instanceId = "default",
  displayName = "Custom Analysis",
  surface = "combined",
  autoRunInsight = false,
  onClone,
  onDelete,
  onRename,
  canDelete = false,
  canClone = true,
  availableAdAccounts,
  adAccountResolution,
  selectedAdAccountIds,
  onAdAccountsChange,
}: PerformanceDetailsProps) => {
  const {
    getUaPerformanceDetailApi,
    getUaPerformanceDailyApi,
    getUaPerformanceGroupApi,
    generateInsightApi,
    listInsightRunsApi,
    getInsightRunApi,
  } = useDashboardApi({
    scope: "scan_all",
    selectedAdAccountIds,
  });
  const { keys } = useKeys();
  const {
    selectedWorkspaceCode,
    selectedAdAccountId,
    setScope,
    resolveWorkspaceLabel,
    adAccountOptionsByWorkspace,
  } = useV2Scope();
  const { setActiveAgent } = useAgentScope();
  // Action targets (bulk edit, FB redirect, chat session) still need a single
  // workspace/adAccount anchor; queries themselves run cross-workspace.
  const workspaceCode = selectedWorkspaceCode || keys.workspace?.workspaceCode || "";
  const adAccountId = selectedAdAccountId || keys.workspace?.manageAdAccounts?.[0]?.id || "";
  const canShowTestInsight =
    process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_ENVIRONMENT === "qc";

  const [insightStatus, setInsightStatus] = useState<InsightStatus>("idle");
  const [insightContent, setInsightContent] = useState("");
  const [insightCard, setInsightCard] = useState<InsightCardV1 | null>(null);
  const [insightCache, setInsightCache] = useState<InsightRunCacheMeta | null>(null);
  const [insightTraceId, setInsightTraceId] = useState<string | null>(null);
  const [insightSuggestions, setInsightSuggestions] = useState<AnalyzerCampaignSuggestion[]>([]);
  const [selectedSuggestionIds, setSelectedSuggestionIds] = useState<Set<string>>(new Set());
  const [insightError, setInsightError] = useState("");
  const [insightUpdatedAt, setInsightUpdatedAt] = useState("");
  const [insightElapsedSeconds, setInsightElapsedSeconds] = useState(0);
  const [insightLoadingLabel, setInsightLoadingLabel] = useState("Generating insight");
  const [insightHistoryOpen, setInsightHistoryOpen] = useState(false);
  const [insightHistoryStatus, setInsightHistoryStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [insightHistoryItems, setInsightHistoryItems] = useState<InsightRunListItem[]>([]);
  const [insightHistoryError, setInsightHistoryError] = useState("");
  const [loadingInsightRunId, setLoadingInsightRunId] = useState<string | null>(null);
  const [insightCachePersistenceEnabled, setInsightCachePersistenceEnabled] = useState(true);
  const trackedSuggestionViewKeyRef = useRef("");
  const autoRunInsightKeyRef = useRef("");
  const showAnalysisSurface = surface !== "insight";
  const showInsightSurface = surface !== "analysis";
  const showManualInsightControls = surface !== "analysis";
  const isInsightOnlySurface = surface === "insight";
  const insightElapsedLabel = formatInsightElapsedTime(insightElapsedSeconds);
  const effectiveAdAccountResolution = useMemo<SmartDashboardAdAccountResolution>(
    () =>
      adAccountResolution ?? {
        status: "all",
        workspaceCodes: [],
        accounts: availableAdAccounts ?? [],
      },
    [adAccountResolution, availableAdAccounts],
  );
  const hasSmartDashboardMapping = effectiveAdAccountResolution.status !== "missing_mapping";
  const limitBudgetCampaignInput =
    (Number(keys?.limits?.find((l) => l.code === "campaign_budget")?.maxValue) ?? 20000) / 100;

  const { doCreateQueueBulkFacebook, isLoading: isLoadingQueue } = useApiQueue();

  const [metricPreset, setMetricPreset] = useState<MetricPreset>("cpi");
  const [viewType, setViewType] = useState<ViewType>("campaign");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Column visibility per instanceId, persisted to localStorage
  const roasColsKey = `ca_roas_cols_${instanceId}`;
  const cpiColsKey = `ca_cpi_cols_${instanceId}`;
  const [roasVisibleCols, setRoasVisibleCols] = useState<Set<string>>(() => {
    try {
      const s = localStorage.getItem(roasColsKey);
      return s ? new Set(JSON.parse(s)) : new Set(DEFAULT_ROAS_VISIBLE);
    } catch {
      return new Set(DEFAULT_ROAS_VISIBLE);
    }
  });
  const [cpiVisibleCols, setCpiVisibleCols] = useState<Set<string>>(() => {
    try {
      const s = localStorage.getItem(cpiColsKey);
      return s ? new Set(JSON.parse(s)) : new Set(DEFAULT_CPI_VISIBLE);
    } catch {
      return new Set(DEFAULT_CPI_VISIBLE);
    }
  });
  const updateRoasCols = (cols: Set<string>) => {
    setRoasVisibleCols(cols);
    try {
      localStorage.setItem(roasColsKey, JSON.stringify([...cols]));
    } catch {}
  };
  const updateCpiCols = (cols: Set<string>) => {
    setCpiVisibleCols(cols);
    try {
      localStorage.setItem(cpiColsKey, JSON.stringify([...cols]));
    } catch {}
  };

  // Per-instance name column width

  // Per-column name widths — each column has its own independent width
  const nameWidthsKey = `creative_name_widths_${viewType}`;
  const NAME_COL_DEFAULTS = { name: 180, status: 120 };
  const [nameColWidths, setNameColWidths] = useState<Record<string, number>>(() => {
    try {
      const s = localStorage.getItem(nameWidthsKey);
      return s ? { ...NAME_COL_DEFAULTS, ...JSON.parse(s) } : { ...NAME_COL_DEFAULTS };
    } catch {
      return { ...NAME_COL_DEFAULTS };
    }
  });
  const updateNameColWidth = (col: string, w: number) => {
    setNameColWidths((prev) => {
      const next = { ...prev, [col]: w };
      try {
        localStorage.setItem(nameWidthsKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Sort state with localStorage by instanceId and metricPreset
  const [sortState, handleSort] = useSortState("creative_analysis_sort", instanceId, metricPreset);

  // Row grouping state - scoped by (instanceId, viewType)
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [groupsByScope, setGroupsByScope] = useState<Record<string, GroupedRow[]>>({});
  const [viewingGroup, setViewingGroup] = useState<GroupedRow | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Scope key for groups
  const scopeKey = useMemo(() => {
    return `${instanceId}_${viewType}`;
  }, [instanceId, viewType]);

  // Get active groups for current scope
  const customGroups = useMemo(() => {
    return groupsByScope[scopeKey] || [];
  }, [groupsByScope, scopeKey]);

  const adAccountTooltipText = useMemo(() => {
    const game = filters.game;
    if (!game || game === "All") {
      return "Hiển thị tất cả tài khoản quảng cáo của tất cả game và workspace.";
    }

    if (effectiveAdAccountResolution.status === "missing_mapping") {
      return `Chưa có mapping Workspace quản lý game "${game}". Smart Dashboard sẽ không gửi toàn bộ tài khoản quảng cáo làm dự phòng.`;
    }

    const workspaceLabels = effectiveAdAccountResolution.workspaceCodes.map((code) => {
      const label = resolveWorkspaceLabel(code);
      return label === code ? code : `${label} (${code})`;
    });

    return (
      `Danh sách tài khoản quảng cáo được lọc theo các Workspace quản lý game "${game}":\n` +
      workspaceLabels.map((lbl) => `• ${lbl}`).join("\n")
    );
  }, [filters.game, effectiveAdAccountResolution, resolveWorkspaceLabel]);

  const adAccountOptions = useMemo(() => {
    if (!availableAdAccounts) return [];
    return availableAdAccounts.map((a) => ({ label: a.name, value: a.id }));
  }, [availableAdAccounts]);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<UaDashboardPerformanceDetailResponseDto | null>(null);

  const [loadingDaily, setLoadingDaily] = useState(true);
  const [dataDaily, setDataDaily] = useState<UaDashboardPerformanceDailyResponseDto | null>(null);

  const [globalAllRows, setGlobalAllRows] = useState<UaPerformanceEntityDto[]>([]);
  const [loadingGlobalRows, setLoadingGlobalRows] = useState(false);

  const [searchName, setSearchName] = useState("");
  const [searchNameSubmitted, setSearchNameSubmitted] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  const [isRestored, setIsRestored] = useState(false);

  // Adjust Creative Dialog state
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [isRenamingTitle, setIsRenamingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(displayName);

  useEffect(() => {
    setTitleDraft(displayName);
  }, [displayName]);

  const handleSaveTitle = useCallback(() => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      toast.error("Card name cannot be empty");
      return;
    }
    onRename?.(instanceId, trimmed);
    setIsRenamingTitle(false);
  }, [instanceId, onRename, titleDraft]);

  const [selectedItem, setSelectedItem] = useState<UaPerformanceEntityDto | null>(null);
  const [openBulkSection, setOpenBulkSection] = useState<string>("");

  // Breakdown dialog state
  const [breakdownDialogOpen, setBreakdownDialogOpen] = useState(false);
  const [selectedForBreakdown, setSelectedForBreakdown] = useState<UaPerformanceEntityDto | null>(
    null,
  );

  // Expand view state
  const [isTableExpanded, setIsTableExpanded] = useState(false);
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set([1]));
  const [rawExpandedData, setRawExpandedData] = useState<UaPerformanceEntityDto[]>([]);
  const [expandedLoading, setExpandedLoading] = useState(false);
  const expandedScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isTableExpanded) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isTableExpanded]);

  useEffect(() => {
    const saved = loadLS<{
      viewType: ViewType;
      metricPreset: MetricPreset;
    }>(CREATIVE_VIEW_LS_KEY);

    if (saved) {
      setViewType(saved.viewType);
      setMetricPreset(saved.metricPreset);
    }

    setIsRestored(true);
  }, []);

  useEffect(() => {
    setSelectedRows(new Set());
    setCurrentPage(1);
    setSearchName("");
    setSearchNameSubmitted("");
  }, [viewType]);

  // selectedAdAccountIds narrows scan_all dashboard queries through ad_account_id.
  // It's not part of the request body, so we use a content signature to force
  // baseRequest to re-memo (and downstream fetch effects to re-fire) when the
  // user changes the ad-account selection.
  const selectedAdAccountSignature = JSON.stringify(selectedAdAccountIds);
  const baseRequest = useMemo(
    () => buildUaDashboardRequest(filters, dateRange),
    [filters, dateRange, selectedAdAccountSignature],
  );

  const request = useMemo(
    () =>
      buildUaPerformanceRequest(baseRequest, viewType, {
        page: currentPage,
        page_size: 10,
        search_name: searchNameSubmitted || undefined,
        sort_by: sortState.column || undefined,
        sort_order: sortState.order || undefined,
      }),
    [baseRequest, currentPage, viewType, sortState, searchNameSubmitted],
  );

  const handleViewFacebook = (campaign_platform_id: string | undefined) => {
    if (!campaign_platform_id) {
      toast.error("Campaign ID is required");
      return;
    }
    if (!adAccountId) {
      toast.error("Ad account is required");
      return;
    }
    // Open URL
    window.open(
      `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&global_scope_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&nav_entry_point=lep_237&selected_campaign_ids=${campaign_platform_id}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`,
      "_blank",
    );
  };

  const handleBulkCreateCampaign = useCallback(
    (adsetInfos: Array<{ adsetId: string; adAccountId: string; workspaceCode?: string }>) => {
      const uniqueAdAccounts = Array.from(
        new Set(adsetInfos.map((info) => info.adAccountId).filter(Boolean)),
      );
      if (uniqueAdAccounts.length > 1) {
        toast.error("Selected adsets must belong to the same ad account.");
        return;
      }

      const uniqueWorkspaces = Array.from(
        new Set(adsetInfos.map((info) => info.workspaceCode).filter(Boolean)),
      );
      if (uniqueWorkspaces.length > 1) {
        toast.error("Selected adsets must belong to the same workspace.");
        return;
      }

      const firstItem = adsetInfos[0];
      if (!firstItem) return;

      const targetAdAccountId = firstItem.adAccountId || adAccountId;
      if (!targetAdAccountId) {
        toast.error("Missing ad account context.");
        return;
      }

      // Resolve workspaceCode for targetAdAccountId from adAccountOptionsByWorkspace
      let targetWorkspaceCode = firstItem.workspaceCode || workspaceCode;
      let targetAccount: any = null;
      for (const [wsCode, accounts] of Object.entries(adAccountOptionsByWorkspace || {})) {
        const found = accounts.find((acc) => String(acc.adAccountId) === String(targetAdAccountId));
        if (found) {
          targetWorkspaceCode = wsCode;
          targetAccount = found;
          break;
        }
      }

      if (!targetWorkspaceCode) {
        toast.error("Missing workspace context for this ad account.");
        return;
      }

      // Determine type: check googleAdAccounts in keys or fall back to strict hyphenated format check
      const isGoogle =
        keys.googleAdAccounts?.some((acc: any) => String(acc.id) === String(targetAdAccountId)) ||
        targetAccount?.platform === "google" ||
        targetAccount?.type === "google" ||
        keys.workspace?.manageAdAccounts?.find(
          (acc) => String(acc.id) === String(targetAdAccountId),
        )?.type === "google" ||
        /^\d{3}-\d{3}-\d{4}$/.test(targetAdAccountId);

      const adsetIdsStr = adsetInfos.map((info) => info.adsetId).join(",");
      const path = isGoogle
        ? `/gg/campaign-creator/?workspaceCode=${targetWorkspaceCode}&adAccountId=${targetAdAccountId}&source_adset_ids=${adsetIdsStr}&include_ads=1`
        : `/fb/campaign-creator/?workspaceCode=${targetWorkspaceCode}&adAccountId=${targetAdAccountId}&source_adset_ids=${adsetIdsStr}&include_ads=1`;

      const opened = window.open(path, "_blank", "noopener,noreferrer");
      if (!opened) {
        toast.error("Please allow pop-ups to open Campaign Creator.");
      }
    },
    [
      workspaceCode,
      adAccountId,
      adAccountOptionsByWorkspace,
      keys.googleAdAccounts,
      keys.workspace?.manageAdAccounts,
    ],
  );

  const selectedStructuredSuggestions = useMemo(
    () =>
      insightSuggestions.filter(
        (suggestion) =>
          selectedSuggestionIds.has(suggestion.suggestionId) &&
          isSuggestionSourceResolved(suggestion),
      ),
    [insightSuggestions, selectedSuggestionIds],
  );

  useEffect(() => {
    if (insightStatus !== "success" || insightSuggestions.length === 0) return;
    const suggestionIds = insightSuggestions.map((suggestion) => suggestion.suggestionId).join(",");
    const runId = insightCache?.run_id || "";
    const trackingKey = `view:${runId || instanceId}:${suggestionIds}`;
    if (trackedSuggestionViewKeyRef.current === trackingKey) return;
    trackedSuggestionViewKeyRef.current = trackingKey;

    trackSuggestionUsageEvent({
      eventName: "suggestion_view_opened",
      eventTime: new Date().toISOString(),
      game: filters.game || insightCard?.scope?.game || "",
      source: "smart_dashboard_insight_card",
      insightRunId: runId || undefined,
      traceId: insightTraceId || undefined,
      clientContext: {
        page: "smart_dashboard",
        component: "SmartCreativeAnalysis",
        instanceId,
      },
    });
  }, [
    filters.game,
    insightCache?.run_id,
    insightCard?.scope?.game,
    insightStatus,
    insightSuggestions,
    insightTraceId,
    instanceId,
  ]);

  const toggleStructuredSuggestion = useCallback(
    (suggestionId: string, checked: boolean) => {
      setSelectedSuggestionIds((prev) => {
        const next = new Set(prev);
        const suggestion = insightSuggestions.find((item) => item.suggestionId === suggestionId);
        if (checked && suggestion && isSuggestionSourceResolved(suggestion)) {
          next.add(suggestionId);
        } else {
          next.delete(suggestionId);
        }
        return next;
      });
    },
    [insightSuggestions],
  );

  const toggleAllStructuredSuggestions = useCallback(
    (checked: boolean) => {
      setSelectedSuggestionIds(
        checked
          ? new Set(
              insightSuggestions
                .filter((suggestion) => isSuggestionSourceResolved(suggestion))
                .map((suggestion) => suggestion.suggestionId),
            )
          : new Set(),
      );
    },
    [insightSuggestions],
  );

  const handleCreateCampaignFromStructuredSuggestions = useCallback(() => {
    if (selectedStructuredSuggestions.length === 0) {
      toast.error("Select at least one suggestion.");
      return;
    }

    const uniqueAdAccounts = Array.from(
      new Set(
        selectedStructuredSuggestions
          .map((suggestion) => suggestion.sourceAdAccountId || adAccountId)
          .filter(Boolean),
      ),
    );
    if (uniqueAdAccounts.length > 1) {
      toast.error("Selected suggestions must belong to the same ad account.");
      return;
    }

    const targetAdAccountId = uniqueAdAccounts[0] || adAccountId;
    const resolvedWorkspaceCode = (() => {
      for (const [wsCode, accounts] of Object.entries(adAccountOptionsByWorkspace || {})) {
        const found = accounts.find((acc) => String(acc.adAccountId) === String(targetAdAccountId));
        if (found) return wsCode;
      }
      return workspaceCode;
    })();

    const invalidSuggestion = selectedStructuredSuggestions.find(
      (suggestion) =>
        (suggestion.sourceLevel && suggestion.sourceLevel !== "adset") ||
        !suggestion.sourceAdsetId ||
        !Array.isArray(suggestion.sourceAdIds) ||
        Boolean(
          suggestion.target &&
            ((suggestion.target.targetLevel && suggestion.target.targetLevel !== "adset") ||
              !suggestion.target.targetAdsetId),
        ),
    );
    if (invalidSuggestion) {
      toast.error("Suggestion is missing source adset context.");
      return;
    }

    const targetWorkspaceCode = resolvedWorkspaceCode;
    if (!targetAdAccountId || !targetWorkspaceCode) {
      toast.error("Missing workspace or ad account context.");
      return;
    }

    const draftId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const draftKey = `${CAMPAIGN_SUGGESTION_DRAFT_PREFIX}:${instanceId}:${draftId}`;
    const selectedIds = selectedStructuredSuggestions.map((suggestion) => suggestion.suggestionId);
    const suggestionTracking = buildSuggestionTrackingMeta({
      game: filters.game || insightCard?.scope?.game || "",
      insightRunId: insightCache?.run_id,
      traceId: insightTraceId,
      suggestionsDraftKey: draftKey,
      selectedSuggestionIds: selectedIds,
    });

    const draftPayload = JSON.stringify({
      createdAt: new Date().toISOString(),
      suggestions: selectedStructuredSuggestions,
      suggestionTracking,
    });

    try {
      sessionStorage.setItem(draftKey, draftPayload);
      localStorage.setItem(draftKey, draftPayload);
    } catch {
      toast.error("Cannot prepare campaign suggestions. Please retry.");
      return;
    }

    trackSuggestionUsageEvent({
      eventName: "create_clicked",
      eventTime: new Date().toISOString(),
      game: suggestionTracking?.game || filters.game || insightCard?.scope?.game || "",
      source: "smart_dashboard_insight_card",
      flow: "campaign",
      insightRunId: suggestionTracking?.insightRunId,
      traceId: suggestionTracking?.traceId || undefined,
      suggestionsDraftKey: draftKey,
      selectedSuggestionCount: selectedIds.length,
      clientContext: {
        page: "smart_dashboard",
        component: "SmartCreativeAnalysis",
        instanceId,
      },
    });

    const campaignCreatorUrl = `/fb/campaign-creator/?workspaceCode=${encodeURIComponent(targetWorkspaceCode)}&adAccountId=${encodeURIComponent(targetAdAccountId)}&suggestions_draft_key=${encodeURIComponent(draftKey)}`;
    const opened = window.open(campaignCreatorUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      toast.error("Please allow pop-ups to open Campaign Creator.");
    }
  }, [
    adAccountId,
    adAccountOptionsByWorkspace,
    filters.game,
    instanceId,
    insightCache?.run_id,
    insightCard?.scope?.game,
    insightTraceId,
    selectedStructuredSuggestions,
    workspaceCode,
  ]);

  const [baseReady, setBaseReady] = useState(false);

  useEffect(() => {
    if (!hasSmartDashboardMapping) {
      setLoading(false);
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);

    getUaPerformanceDetailApi(request)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [request, hasSmartDashboardMapping]);

  useEffect(() => {
    if (!hasSmartDashboardMapping) {
      setLoadingDaily(false);
      setDataDaily(null);
      return;
    }
    let cancelled = false;
    setLoadingDaily(true);

    // Create a request without sort and pagination for daily data
    // This ensures all items' daily metrics are fetched, regardless of sort state
    const dailyRequest = buildUaPerformanceRequest(baseRequest, viewType, {
      page: 1,
      page_size: 100, // Fetch all items for daily data
      search_name: searchNameSubmitted || undefined,
      sort_by: undefined, // Don't sort for daily data
      sort_order: undefined,
    });

    getUaPerformanceDailyApi(dailyRequest)
      .then((res) => {
        if (!cancelled) setDataDaily(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingDaily(false);
      });

    return () => {
      cancelled = true;
    };
  }, [baseRequest, viewType, searchNameSubmitted, hasSmartDashboardMapping]);

  useEffect(() => {
    if (!workspaceCode || !adAccountId || !hasSmartDashboardMapping) {
      if (!hasSmartDashboardMapping) setGlobalAllRows([]);
      return;
    }

    let cancelled = false;
    setLoadingGlobalRows(true);

    const globalRequest = buildUaPerformanceRequest(baseRequest, viewType, {
      page: 1,
      page_size: 100, // Fetch up to 100 items globally
      search_name: searchNameSubmitted || undefined,
      sort_by: undefined,
      sort_order: undefined,
    });

    getUaPerformanceDetailApi(globalRequest)
      .then((res) => {
        if (!cancelled && res) {
          setGlobalAllRows(res.items || []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingGlobalRows(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    baseRequest,
    viewType,
    searchNameSubmitted,
    workspaceCode,
    adAccountId,
    hasSmartDashboardMapping,
  ]);

  useEffect(() => {
    if (!loading && !loadingDaily && data && dataDaily) {
      setBaseReady(true);
    } else {
      setBaseReady(false);
    }
  }, [loading, loadingDaily, data, dataDaily]);

  // Load saved groups for current scope on mount and when scope changes
  useEffect(() => {
    if (!isRestored) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);
    const savedGroups = loadLS<GroupedRow[]>(groupKey);

    if (savedGroups?.length) {
      setGroupsByScope((prev) => ({
        ...prev,
        [scopeKey]: savedGroups,
      }));
    }
  }, [isRestored, scopeKey, viewType, instanceId]);

  const renderDayByDayTable = (targetId: string, isExpanded: boolean) => {
    // Check if target is a group
    const group = customGroups.find((g) => g.id === targetId);

    if (group && group.dailyMetrics) {
      const content = (
        <div className="border-border bg-card rounded-lg border">
          <Table className="w-full table-fixed border-collapse p-0!" wrapperClassName="w-full p-0!">
            <TableHeader className="bg-card sticky top-0 z-20">
              <TableRow className="hover:bg-muted">
                <TableHead className="bg-card sticky left-0 z-20 w-6"></TableHead>
                <TableHead colSpan={2} className="bg-card sticky left-6 z-20 text-xs">
                  Date
                </TableHead>

                {metricPreset === "cpi" && <CpiMetricHeaders visibleCols={cpiVisibleCols} />}
                {metricPreset === "roas" && <RoasMetricHeaders visibleCols={roasVisibleCols} />}

                <TableHead className="w-1/20"></TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {group.dailyMetrics.map((day) => (
                <TableRow key={day.date} className="hover:bg-muted/30">
                  <TableCell className="bg-card sticky left-0 z-10 w-6"></TableCell>
                  <TableCell colSpan={2} className="bg-card sticky left-6 z-10 text-xs">
                    <DateCellWithAction date={day.date} />
                  </TableCell>

                  {metricPreset === "cpi" && (
                    <CpiMetricCells metric={day} visibleCols={cpiVisibleCols} />
                  )}
                  {metricPreset === "roas" && (
                    <RoasMetricCells metric={day} visibleCols={roasVisibleCols} />
                  )}

                  <TableCell></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );

      // ✅ If expanded mode → return DIV (no <tr>)
      if (isExpanded) {
        return content;
      }

      // ✅ Normal table mode → return TableRow
      return (
        <TableRow>
          <TableCell colSpan={20} className="p-0">
            {content}
          </TableCell>
        </TableRow>
      );
    }

    if (loadingDaily || !dataDaily)
      return (
        <div className="text-muted-foreground flex items-center justify-center py-12">
          Loading...
        </div>
      );

    const targetData = dataDaily.items.find((item) => item.id === targetId);

    if (!targetData)
      return (
        <div className="border-border flex items-center justify-center rounded-md border border-dashed py-12">
          <p className="text-muted-foreground text-sm">No data found</p>
        </div>
      );

    return (
      <Table className="w-full table-fixed border-collapse p-0!" wrapperClassName="w-full p-0!">
        <TableHeader className="bg-card sticky top-0 z-20">
          <TableRow className="hover:bg-muted">
            <TableHead className="bg-card sticky left-0 z-20 w-6"></TableHead>
            <TableHead colSpan={2} className="bg-card sticky left-6 z-20 w-8/35 text-xs">
              Date
            </TableHead>
            {metricPreset === "cpi" && <CpiMetricHeaders visibleCols={cpiVisibleCols} />}
            {metricPreset === "roas" && <RoasMetricHeaders visibleCols={roasVisibleCols} />}
            <TableHead className="w-1/20"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {targetData.daily_metrics.map((day) => (
            <TableRow key={day.date} className="hover:bg-muted/30">
              <TableCell className="bg-card sticky left-0 z-10 w-6"></TableCell>
              <TableCell colSpan={2} className="bg-card sticky left-6 z-10 text-xs">
                <DateCellWithAction date={day.date} />
              </TableCell>
              {metricPreset === "cpi" && (
                <CpiMetricCells metric={day} visibleCols={cpiVisibleCols} />
              )}
              {metricPreset === "roas" && (
                <RoasMetricCells metric={day} visibleCols={roasVisibleCols} />
              )}
              <TableCell></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.items;
  }, [data]);

  // 🔥 PURE TRANSFORMATION: Build member ID set from groups
  const groupedMemberIds = useMemo(() => {
    const set = new Set<string>();
    customGroups.forEach((group) => {
      group.memberIds.forEach((id) => set.add(id));
    });
    return set;
  }, [customGroups]);

  // 🔥 PURE TRANSFORMATION: Normal view data (page + groups)
  const normalViewData = useMemo(() => {
    if (!filteredData) return [];

    // Filter out members that belong to any group
    const nonGroupItems = filteredData.filter((item) => !groupedMemberIds.has(item.id));

    // Transform groups to proper UaPerformanceEntityDto with metrics
    const groupItems = customGroups.map(
      (group) =>
        ({
          id: group.id,
          name: group.name,
          status: group.status ?? "active",
          ...group.metrics,
        }) as UaPerformanceEntityDto,
    );

    // Groups always appear first, then remaining page items
    return [...groupItems, ...nonGroupItems];
  }, [filteredData, customGroups, groupedMemberIds]);

  const insightTopRows = useMemo(() => {
    if (!globalAllRows) return [];

    // Filter out members that belong to any group
    const nonGroupItems = globalAllRows.filter((item) => !groupedMemberIds.has(item.id));

    // Transform groups to proper UaPerformanceEntityDto with metrics
    const groupItems = customGroups.map(
      (group) =>
        ({
          id: group.id,
          name: group.name,
          status: group.status ?? "active",
          ...group.metrics,
        }) as UaPerformanceEntityDto,
    );

    // Combine them
    const combined = [...groupItems, ...nonGroupItems];

    // Sort by the active preset spend column descending
    const targetCol = metricPreset === "cpi" ? "spend_cpi" : "spend_roas";
    const sorted = [...combined].sort((a, b) => (b[targetCol] ?? 0) - (a[targetCol] ?? 0));

    // Take the top 10
    return sorted.slice(0, INSIGHT_TOP_ROWS);
  }, [globalAllRows, customGroups, groupedMemberIds, metricPreset]);
  useEffect(() => {
    if (insightStatus !== "success" && insightStatus !== "error") return;
    if (!insightCachePersistenceEnabled) return;
    const payload: InsightCacheEntry = {
      status: insightStatus,
      content: insightContent,
      insightCard,
      suggestions: insightSuggestions,
      cache: insightCache,
      traceId: insightTraceId,
      error: insightError || undefined,
      updatedAt: insightUpdatedAt || new Date().toISOString(),
      snapshot: {
        viewType,
        metricPreset,
        filters,
        dateFrom: toIsoDate(dateRange?.from),
        dateTo: toIsoDate(dateRange?.to),
      },
    };
    try {
      localStorage.setItem(buildInsightCacheKey(instanceId), JSON.stringify(payload));
    } catch {
      // ignore localStorage quota errors
    }
  }, [
    dateRange?.from,
    dateRange?.to,
    filters,
    insightContent,
    insightCard,
    insightCache,
    insightTraceId,
    insightError,
    insightSuggestions,
    insightStatus,
    insightUpdatedAt,
    insightCachePersistenceEnabled,
    instanceId,
    metricPreset,
    viewType,
  ]);

  useEffect(() => {
    if (insightStatus !== "loading") {
      setInsightElapsedSeconds(0);
      return;
    }
    const startedAt = Date.now();
    setInsightElapsedSeconds(0);
    const intervalId = window.setInterval(() => {
      setInsightElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [insightStatus]);

  const insightDisabledReason = insightTopRows.length === 0 ? "Không đủ data để phân tích" : "";
  const isInsightDisabled = insightDisabledReason.length > 0;

  const loadInsightFromCache = useCallback(
    (currentSnapshot: InsightCacheEntry["snapshot"]): boolean => {
      try {
        const raw = localStorage.getItem(buildInsightCacheKey(instanceId));
        if (!raw) return false;
        const parsed = JSON.parse(raw) as InsightCacheEntry;
        if (
          parsed.status === "success" &&
          (parsed.content || parsed.insightCard) &&
          isFreshInsightCacheEntry(parsed) &&
          JSON.stringify(parsed.snapshot) === JSON.stringify(currentSnapshot)
        ) {
          setInsightCachePersistenceEnabled(true);
          setInsightStatus("success");
          setInsightContent(parsed.content);
          setInsightCard(normalizeInsightCard(parsed.insightCard ?? null));
          setInsightCache(parsed.cache ?? null);
          setInsightTraceId(parsed.traceId ?? null);
          setInsightSuggestions(parsed.suggestions ?? []);
          setSelectedSuggestionIds(new Set());
          setInsightError("");
          setInsightUpdatedAt(parsed.updatedAt ?? new Date().toISOString());
          return true;
        }
      } catch {
        // ignore parse errors and treat cache as a miss
      }
      return false;
    },
    [instanceId],
  );

  const applyInsightResponse = useCallback(
    (response: GenerateInsightResponseDto, options?: { persistCache?: boolean }) => {
      if (!response.success || (!response.insights && !response.insight_card)) {
        throw new Error("Không nhận được kết quả phân tích từ Backend.");
      }
      setInsightCachePersistenceEnabled(options?.persistCache ?? true);
      setInsightContent(response.insights ?? "");
      setInsightCard(normalizeInsightCard(response.insight_card ?? null));
      setInsightCache(response.cache ?? null);
      setInsightTraceId(response.trace_id ?? null);
      setInsightSuggestions(response.suggestions ?? []);
      setSelectedSuggestionIds(new Set());
      setInsightStatus("success");
      setInsightError("");
      setInsightUpdatedAt(new Date().toISOString());
    },
    [],
  );

  const loadInsightHistory = useCallback(async () => {
    const game = typeof filters.game === "string" ? filters.game.trim() : "";
    if (!game) {
      setInsightHistoryStatus("success");
      setInsightHistoryItems([]);
      setInsightHistoryError("");
      return;
    }
    setInsightHistoryStatus("loading");
    setInsightHistoryError("");
    try {
      const { dateFrom, dateTo } = getInsightHistoryDateRange();
      const response = await listInsightRunsApi({
        game,
        dateFrom,
        dateTo,
        limit: 20,
        offset: 0,
      });
      setInsightHistoryItems(response.items ?? []);
      setInsightHistoryStatus("success");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không tải được lịch sử insight.";
      setInsightHistoryError(message);
      setInsightHistoryStatus("error");
    }
  }, [filters.game, listInsightRunsApi]);

  const handleInsightHistoryOpenChange = useCallback(
    (open: boolean) => {
      setInsightHistoryOpen(open);
      if (open && insightHistoryStatus === "idle") {
        void loadInsightHistory();
      }
    },
    [insightHistoryStatus, loadInsightHistory],
  );

  const loadInsightRun = useCallback(
    async (runId: string) => {
      setLoadingInsightRunId(runId);
      setInsightLoadingLabel("Loading run");
      setInsightStatus("loading");
      setInsightError("");
      setInsightCard(null);
      setInsightCache(null);
      setInsightTraceId(null);
      try {
        const response = await getInsightRunApi(runId);
        applyInsightResponse(response, { persistCache: false });
        setInsightHistoryOpen(false);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Không tải được insight run.";
        setInsightStatus("error");
        setInsightCard(null);
        setInsightCache(null);
        setInsightTraceId(null);
        setInsightError(message);
        setInsightUpdatedAt(new Date().toISOString());
        toast.error(message);
      } finally {
        setLoadingInsightRunId(null);
      }
    },
    [applyInsightResponse, getInsightRunApi],
  );

  const runInsight = useCallback(
    async (opts?: { skipCache?: boolean; cacheOnly?: boolean }) => {
      const currentSnapshot: InsightCacheEntry["snapshot"] = {
        viewType,
        metricPreset,
        filters,
        dateFrom: toIsoDate(dateRange?.from),
        dateTo: toIsoDate(dateRange?.to),
      };

      // Regenerate flow bypasses the cache to force a fresh BE call even when
      // the snapshot matches the prior successful run.
      if (!opts?.skipCache) {
        const cacheLoaded = loadInsightFromCache(currentSnapshot);
        if (cacheLoaded || opts?.cacheOnly) return;
      } else if (opts?.cacheOnly) {
        return;
      }

      if (!workspaceCode || !adAccountId) {
        toast.error("Missing workspace or ad account context.");
        return;
      }
      if (!hasSmartDashboardMapping) {
        const message = "Missing workspace mapping for this game.";
        setInsightStatus("error");
        setInsightError(message);
        toast.error(message);
        return;
      }

      setScope(workspaceCode, adAccountId);
      setActiveAgent(INSIGHT_AGENT_ID);
      setInsightCachePersistenceEnabled(true);
      setInsightLoadingLabel("Generating insight");
      setInsightStatus("loading");
      setInsightError("");
      setInsightCard(null);
      setInsightCache(null);
      setInsightTraceId(null);

      try {
        const from = toIsoDate(dateRange?.from) || toIsoDate(new Date());
        const to = toIsoDate(dateRange?.to) || toIsoDate(new Date());

        const response = await generateInsightApi({
          instanceId,
          viewType,
          metricPreset,
          filters,
          date_range: { from, to },
          async: true,
          force: Boolean(opts?.skipCache),
        });

        applyInsightResponse(response, { persistCache: true });
      } catch (error) {
        const message =
          error instanceof Error && error.message ? error.message : "Insight failed. Please retry.";
        setInsightStatus("error");
        setInsightCard(null);
        setInsightCache(null);
        setInsightTraceId(null);
        setInsightError(message);
        setInsightUpdatedAt(new Date().toISOString());
        toast.error(message);
      }
    },
    [
      adAccountId,
      dateRange,
      filters,
      instanceId,
      loadInsightFromCache,
      metricPreset,
      generateInsightApi,
      hasSmartDashboardMapping,
      setActiveAgent,
      setScope,
      viewType,
      workspaceCode,
      applyInsightResponse,
    ],
  );

  useEffect(() => {
    if (!autoRunInsight || !showInsightSurface || insightStatus !== "idle" || isInsightDisabled) {
      return;
    }
    const autoRunKey = JSON.stringify({
      instanceId,
      viewType,
      metricPreset,
      filters,
      dateFrom: toIsoDate(dateRange?.from),
      dateTo: toIsoDate(dateRange?.to),
    });
    if (autoRunInsightKeyRef.current === autoRunKey) return;
    autoRunInsightKeyRef.current = autoRunKey;
    void runInsight({ cacheOnly: true });
  }, [
    autoRunInsight,
    dateRange?.from,
    dateRange?.to,
    filters,
    instanceId,
    insightStatus,
    isInsightDisabled,
    metricPreset,
    runInsight,
    showInsightSurface,
    viewType,
  ]);

  // 🔥 PURE TRANSFORMATION: Expanded view data (all loaded + groups)
  const expandedViewData = useMemo(() => {
    if (!rawExpandedData) return [];

    // Filter out members that belong to any group
    const filtered = rawExpandedData.filter((item) => !groupedMemberIds.has(item.id));

    // Transform groups to proper UaPerformanceEntityDto with metrics
    const groupItems = customGroups.map(
      (group) =>
        ({
          id: group.id,
          name: group.name,
          status: group.status ?? "active",
          ...group.metrics,
        }) as UaPerformanceEntityDto,
    );

    // Groups always appear first
    return [...groupItems, ...filtered];
  }, [rawExpandedData, customGroups, groupedMemberIds]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const toggleRowSelection = useCallback(
    (id: string) => {
      const newSelected = new Set(selectedRows);
      if (newSelected.has(id)) {
        newSelected.delete(id);
      } else {
        newSelected.add(id);
      }
      setSelectedRows(newSelected);
    },
    [selectedRows],
  );

  const handleCreateGroup = async (memberIds: string[], groupName: string) => {
    try {
      const res = await getUaPerformanceGroupApi(request, {
        group_params: [
          {
            group_name: groupName,
            viewType: viewType,
            target_ids: memberIds,
          },
        ],
      });

      const groupResult = res.results[0];

      const newGroup: GroupedRow = {
        id: `group_${groupResult.group_id}`,
        name: groupResult.group_name,
        memberIds,
        memberNames: filteredData.filter((d) => memberIds.includes(d.id)).map((d) => d.name),
        status: groupResult.group_status,
        metrics: groupResult.group_metrics,
        dailyMetrics: groupResult.daily_metrics,
      };

      // Update groups state scoped by (instanceId, viewType)
      setGroupsByScope((prev) => ({
        ...prev,
        [scopeKey]: [...(prev[scopeKey] || []), newGroup],
      }));

      // Save to localStorage
      const groupKey = generateGroupStorageKey(viewType, instanceId);
      const groupsToSave = [...customGroups, newGroup];
      saveLS(groupKey, groupsToSave);

      generateOverallAiSummary();
    } catch (e) {
      toast.error("Create group failed");
    }
  };

  const handleRemoveGroup = (groupId: string) => {
    const group = customGroups.find((g) => g.id === groupId);
    if (!group) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);

    // Update groups state
    const updated = customGroups.filter((g) => g.id !== groupId);

    setGroupsByScope((prev) => ({
      ...prev,
      [scopeKey]: updated,
    }));

    // Save to localStorage
    try {
      if (updated.length > 0) {
        saveLS(groupKey, updated);
      } else {
        localStorage.removeItem(groupKey);
      }
    } catch (e) {
      console.error("Failed to update localStorage:", e);
    }

    toast.info("Group removed");
    generateOverallAiSummary();
  };

  const handleActionImmediately = useCallback((creative: UaPerformanceEntityDto) => {
    setSelectedItem(creative);
    setAdjustDialogOpen(true);
  }, []);

  const handleActionComplete = useCallback(() => {
    setAdjustDialogOpen(false);
    setSelectedItem(null);
  }, []);

  const handleOpenBulkEdit = useCallback(() => {
    setOpenBulkSection("budget");
  }, []);

  const handleUpdateBulkEdit = useCallback(
    async (type: string, action: string, payloadData: any) => {
      const payload = { ...payloadData, ids: selectedItem ? [selectedItem.id] : [] };

      const res = await doCreateQueueBulkFacebook({
        workspaceCode,
        adAccountId,
        type,
        action,
        payload,
      });

      if (res.result === "success") {
        if (res.stats.total) {
          toast.success(
            res.stats.total +
              " queues created successfully." +
              (res.allowAutoApprove
                ? " Auto-approved"
                : " Waiting for approval (" + res.finalApproveRole + ")"),
          );
        } else if (res.stats.is_qc) {
          toast.success("QC - Update successfully");
          const url = new URL(window.location.href);
          url.searchParams.set("rand", Math.random().toString());
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No queues created. Please check your selection.");
        }
        setOpenBulkSection("");
        setSelectedItem(null);
      }
    },
    [selectedItem, doCreateQueueBulkFacebook, workspaceCode, adAccountId],
  );

  // AI Summary for the overall creative performance
  const [overallAiSummary, setOverallAiSummary] = useState<{
    working: string;
    churning: string;
    direction: string;
    workingActions?: string[];
    churningActions?: string[];
    directionActions?: string[];
  } | null>(null);
  const [overallAiLoading, setOverallAiLoading] = useState(false);
  const [expandedCard, setExpandedCard] = useState<"working" | "churning" | "direction" | null>(
    null,
  );

  const generateOverallAiSummary = async () => {
    setOverallAiLoading(true);
    setOverallAiSummary(null);
    setOverallAiLoading(false);
  };
  useEffect(() => {
    generateOverallAiSummary();
  }, []);

  const toggleCard = (card: "working" | "churning" | "direction") => {
    setExpandedCard(expandedCard === card ? null : card);
  };

  const getStatusBadge = (status: string) => {
    if (!status || status == null || status == undefined) {
      return <Badge variant="outline">{status}</Badge>;
    }
    switch (status.toLowerCase()) {
      case "active":
        return (
          <Badge className="border-emerald-500/30 bg-emerald-500/20 text-emerald-400">Active</Badge>
        );
      case "paused":
        return <Badge variant="secondary">Paused</Badge>;
      case "ended":
        return <Badge variant="outline">Ended</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const getTrendIcon = (trend: "up" | "down" | "stable") => {
    switch (trend) {
      case "up":
        return <TrendingUpIcon className="h-4 w-4 text-emerald-400" />;
      case "down":
        return <TrendingDownIcon className="text-destructive h-4 w-4" />;
      default:
        return <div className="bg-muted-foreground h-0.5 w-4 rounded-full" />;
    }
  };

  const getColSpan = () => {
    const BASE_COLUMNS = 4; // checkbox + expand + name + status
    const ACTION_COLUMN = 1;
    const metricColumns = metricPreset === "cpi" ? cpiVisibleCols.size : roasVisibleCols.size;
    return BASE_COLUMNS + metricColumns + ACTION_COLUMN + 10;
  };

  const handleShowBreakdown = (item: UaPerformanceEntityDto) => {
    setSelectedForBreakdown(item);
    setBreakdownDialogOpen(true);
  };

  const getBreakdownMemberIds = (itemId: string): string[] => {
    const group = customGroups.find((g) => g.id === itemId);
    if (group) {
      return group.memberIds;
    }
    return [itemId];
  };

  // Handle infinite scroll in expanded view
  useEffect(() => {
    if (!isTableExpanded) return;
    if (expandedLoading) return;

    const container = expandedScrollRef.current;
    if (!container) return;

    const totalPages = data?.metadata?.total_pages || 1;

    if (expandedPages.size >= totalPages) return;

    const checkAndLoad = () => {
      const hasScroll = container.scrollHeight > container.clientHeight;

      if (!hasScroll) {
        const nextPage = expandedPages.size + 1;

        setExpandedLoading(true);

        const request = buildUaPerformanceRequest(baseRequest, viewType, {
          page: nextPage,
          page_size: 10,
          search_name: undefined,
          sort_by: sortState.column || undefined,
          sort_order: sortState.order || undefined,
        });

        getUaPerformanceDetailApi(request)
          .then((res) => {
            setExpandedPages((prev) => {
              const newSet = new Set(prev);
              newSet.add(nextPage);
              return newSet;
            });

            setRawExpandedData((prev) => {
              const existingIds = new Set(prev.map((i) => i.id));
              const newItems = res.items.filter((i) => !existingIds.has(i.id));
              return [...prev, ...newItems];
            });
          })
          .finally(() => setExpandedLoading(false));
      }
    };

    // 🔥 wait for DOM paint
    requestAnimationFrame(() => {
      requestAnimationFrame(checkAndLoad);
    });
  }, [
    isTableExpanded,
    rawExpandedData.length, // 👈 important
    expandedPages,
    expandedLoading,
    data?.metadata?.total_pages,
    baseRequest,
    viewType,
    sortState,
  ]);

  // Load initial expanded data when expanding
  // Sync expanded data with grouped data
  useEffect(() => {
    if (!isTableExpanded) return;
    if (!data) return;

    // Initialize expanded data with first page if empty
    if (rawExpandedData.length === 0) {
      setRawExpandedData(data.items);
    }
  }, [data?.items, isTableExpanded, customGroups]);

  // When viewType changes while expanded, clear existing expanded data and reload page 1
  useEffect(() => {
    if (!isTableExpanded) return;

    let cancelled = false;
    setExpandedLoading(true);
    setRawExpandedData([]);
    setExpandedPages(new Set([1]));

    const req = buildUaPerformanceRequest(baseRequest, viewType, {
      page: 1,
      page_size: 10,
      search_name: undefined,
      sort_by: sortState.column || undefined,
      sort_order: sortState.order || undefined,
    });

    getUaPerformanceDetailApi(req)
      .then((res) => {
        if (cancelled) return;
        setRawExpandedData(res.items || []);
      })
      .catch((err) => {
        console.error("Failed to reload expanded data on viewType change", err);
      })
      .finally(() => {
        if (!cancelled) setExpandedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isTableExpanded, viewType, baseRequest, sortState]);

  // 🔥 Auto-load if content doesn't fill viewport - keeps loading until content scrollable or all pages loaded
  useEffect(() => {
    if (!isTableExpanded) return;
    if (expandedLoading) return;

    const container = expandedScrollRef.current;
    if (!container) return;

    const totalPages = data?.metadata?.total_pages || 1;

    // Already loaded all pages
    if (expandedPages.size >= totalPages) return;

    // Check if content fills viewport
    const hasScroll = container.scrollHeight > container.clientHeight;

    // If content doesn't fill viewport, load next page
    if (!hasScroll) {
      const nextPage = expandedPages.size + 1;

      setExpandedLoading(true);

      const request = buildUaPerformanceRequest(baseRequest, viewType, {
        page: nextPage,
        page_size: 10,
        search_name: undefined,
        sort_by: sortState.column || undefined,
        sort_order: sortState.order || undefined,
      });

      getUaPerformanceDetailApi(request)
        .then((res) => {
          setExpandedPages((prev) => {
            const newSet = new Set(prev);
            newSet.add(nextPage);
            return newSet;
          });

          setRawExpandedData((prev) => {
            const existingIds = new Set(prev.map((i) => i.id));
            const newItems = res.items.filter((i) => !existingIds.has(i.id));
            return [...prev, ...newItems];
          });
        })
        .finally(() => setExpandedLoading(false));
    }
  }, [
    isTableExpanded,
    expandedLoading,
    expandedPages,
    rawExpandedData.length,
    data?.metadata?.total_pages,
    baseRequest,
    viewType,
    sortState,
  ]);

  return (
    <>
      {isTableExpanded ? (
        // EXPANDED VIEW - Full page with infinite scroll
        <div className="bg-background/95 fixed inset-0 z-50 mb-0 flex flex-col backdrop-blur-sm">
          {/* Header with close button */}
          <div className="border-border/50 bg-card/50 flex shrink-0 items-center justify-between gap-4 border-b px-6 py-4">
            <div className="flex flex-1 flex-col gap-2">
              <h2 className="text-xl font-semibold">Creative Analysis - Expanded View</h2>

              <div className="flex items-center gap-3">
                {/* Search */}
                <input
                  type="text"
                  placeholder={`Search ${viewType} name...`}
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setSearchNameSubmitted(searchName);
                      setCurrentPage(1);
                    }
                  }}
                  className="border-border bg-background focus:ring-primary/40 h-8 w-72 rounded-md border px-3 text-sm focus:ring-2 focus:outline-none"
                />

                {/* View Type */}
                <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="campaign">Campaign</SelectItem>
                    <SelectItem value="adset">Ad Set</SelectItem>
                    <SelectItem value="ad">Ad</SelectItem>
                  </SelectContent>
                </Select>

                {/* Metric Preset */}
                <Select
                  value={metricPreset}
                  onValueChange={(v: MetricPreset) => setMetricPreset(v)}
                >
                  <SelectTrigger className="w-37.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cpi">CPI-view</SelectItem>
                    <SelectItem value="roas">ROAS-view</SelectItem>
                  </SelectContent>
                </Select>
                {metricPreset === "roas" && (
                  <ColumnPicker
                    cols={ROAS_ALL_COLS}
                    visibleCols={roasVisibleCols}
                    onChange={updateRoasCols}
                  />
                )}
                {metricPreset === "cpi" && (
                  <ColumnPicker
                    cols={CPI_ALL_COLS}
                    visibleCols={cpiVisibleCols}
                    onChange={updateCpiCols}
                  />
                )}
              </div>
            </div>

            {/* Close */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsTableExpanded(false);
                setRawExpandedData([]);
                setExpandedPages(new Set([1]));
              }}
            >
              <XIcon className="h-4 w-4" />
            </Button>
          </div>

          {/* Row Grouping Manager */}
          <RowGroupingManager
            data={filteredData}
            selectedRows={selectedRows}
            onSelectionChange={setSelectedRows}
            groups={customGroups}
            onCreateGroup={handleCreateGroup}
            onRemoveGroup={handleRemoveGroup}
            onViewGroupDetails={setViewingGroup}
          />

          {/* Scrollable content area */}
          <div className="flex flex-1 flex-col overflow-hidden" ref={expandedScrollRef}>
            <div className="relative flex-1 overflow-auto whitespace-nowrap">
              <table className="w-full border-collapse">
                <thead className="bg-card border-border sticky top-0 z-20 border-b">
                  <tr className="border-border border-b">
                    <th className="bg-card sticky left-0 z-20 w-8 px-2 py-2 text-left"></th>
                    <th
                      className="bg-card sticky z-20 w-10 px-2 py-2 text-left"
                      style={{ left: 32 }}
                    ></th>
                    <ResizableNameHeader
                      label={`${viewType.charAt(0).toUpperCase() + viewType.slice(1)} Name`}
                      width={nameColWidths.name}
                      onWidthChange={(w) => updateNameColWidth("name", w)}
                      align="left"
                      column="name"
                      sortState={sortState}
                      onSort={handleSort}
                      className="bg-card sticky z-20"
                      style={{ left: 72 }}
                    />
                    <ResizableNameHeader
                      label={`Status`}
                      width={nameColWidths.status}
                      onWidthChange={(w) => updateNameColWidth("status", w)}
                      align="left"
                      column="status"
                      sortState={sortState}
                      onSort={handleSort}
                      className="bg-card sticky z-20"
                      style={{ left: 72 + nameColWidths.name }}
                    />
                    {metricPreset === "cpi" && (
                      <CpiMetricHeaders
                        visibleCols={cpiVisibleCols}
                        sortState={sortState}
                        onSort={handleSort}
                      />
                    )}
                    {metricPreset === "roas" && (
                      <RoasMetricHeaders
                        visibleCols={roasVisibleCols}
                        sortState={sortState}
                        onSort={handleSort}
                      />
                    )}
                    <th className="bg-card border-border/50 sticky right-0 z-20 w-16 border-l px-3 py-2 text-center">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {expandedViewData.length === 0 ? (
                    <tr>
                      <td colSpan={getColSpan()} className="py-8">
                        <div className="border-border mx-4 flex items-center justify-center rounded-md border border-dashed py-6">
                          <p className="text-muted-foreground text-sm">No creatives found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    expandedViewData.map((item) => {
                      const isRowExpanded = expandedRows.has(item.id);
                      const isSelected = selectedRows.has(item.id);
                      const isCustomGroup = customGroups.some((group) => group.id === item.id);

                      return (
                        <Fragment key={item.id}>
                          {/* MAIN ROW */}
                          <tr
                            className={`border-border/50 hover:bg-muted/20 group border-b ${isSelected ? "bg-primary/10" : ""}`}
                          >
                            <td className="bg-card group-hover:bg-muted sticky left-0 z-10 w-8 px-2 py-2">
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => toggleRowSelection(item.id)}
                                disabled={isCustomGroup}
                              />
                            </td>

                            <td
                              className="bg-card group-hover:bg-muted sticky z-10 w-10 px-2 py-2"
                              style={{ left: 32 }}
                            >
                              <RowExpandedButton
                                toggleRow={toggleRow}
                                isRowExpanded={isRowExpanded}
                                itemId={item.id}
                              />
                            </td>

                            <td
                              className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 font-medium"
                              style={{
                                left: 72,
                                width: nameColWidths.name,
                                minWidth: nameColWidths.name,
                                maxWidth: nameColWidths.name,
                              }}
                            >
                              <div className="flex items-center gap-2">
                                {isCustomGroup && (
                                  <div className="relative h-4 w-4 shrink-0">
                                    <div className="bg-primary/40 absolute inset-0 rounded-sm" />
                                    <div className="bg-primary absolute inset-0.75 rounded-sm" />
                                  </div>
                                )}
                                <TruncatedText text={item.name} />
                              </div>
                            </td>

                            <td
                              className="bg-card group-hover:bg-muted sticky z-10 px-3 py-2 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
                              style={{
                                left: 72 + nameColWidths.name,
                                width: nameColWidths.status,
                                minWidth: nameColWidths.status,
                                maxWidth: nameColWidths.status,
                              }}
                            >
                              <div className="w-full flex items-center justify-start overflow-hidden">
                                {getStatusBadge(item.status)}
                              </div>
                            </td>

                            {metricPreset === "cpi" && (
                              <CpiMetricCells metric={item} visibleCols={cpiVisibleCols} />
                            )}
                            {metricPreset === "roas" && (
                              <RoasMetricCells metric={item} visibleCols={roasVisibleCols} />
                            )}

                            <td className="bg-card group-hover:bg-muted border-border/50 sticky right-0 z-10 border-l px-2 py-2 text-center">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <EllipsisIcon className="h-8 w-8 p-0 hover:cursor-pointer" />
                                </DropdownMenuTrigger>

                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    className="gap-2"
                                    hidden={viewType === "campaign"}
                                    onClick={() => handleShowBreakdown(item)}
                                  >
                                    <ExternalLinkIcon className="h-4 w-4" />
                                    Show Details
                                  </DropdownMenuItem>

                                  <DropdownMenuItem
                                    className="gap-2"
                                    hidden={viewType !== "campaign"}
                                    onClick={() => handleActionImmediately(item)}
                                  >
                                    <SettingsIcon className="h-4 w-4" />
                                    Action immediately
                                  </DropdownMenuItem>

                                  <DropdownMenuItem
                                    className="gap-2"
                                    hidden={viewType !== "campaign"}
                                    onClick={() => handleViewFacebook(item.campaign_id)}
                                  >
                                    <ExternalLinkIcon className="h-4 w-4" />
                                    Redirect to Ads Manager
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </td>
                          </tr>

                          {/* EXPANDED ROW */}
                          {isRowExpanded && (
                            <tr className="bg-muted/30 border-border/50 border-b">
                              <td colSpan={getColSpan()} className="p-0">
                                <div className="border-border border-t p-4 px-0">
                                  <div className="sticky left-0 mb-2 inline-block px-4">
                                    <p className="text-muted-foreground text-xs font-medium">
                                      Day by Day Performance
                                    </p>
                                  </div>
                                  <div className="border-border bg-card rounded-lg border">
                                    {renderDayByDayTable(item.id, true)}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Loading indicator at bottom */}
            {expandedLoading && (
              <div className="text-muted-foreground flex items-center justify-center py-8">
                <div className="border-muted-foreground/30 border-t-muted-foreground mr-2 h-4 w-4 animate-spin rounded-full border-2" />
                <span className="text-sm">Loading more creatives...</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        // NORMAL VIEW
        <section id="creative-analysis" className="mb-8 scroll-mt-20">
          <Card
            className={cn(
              "border-border/50 bg-card/80 backdrop-blur-sm",
              isInsightOnlySurface &&
                "rounded-none border-0 bg-transparent shadow-none backdrop-blur-0",
            )}
          >
            {(!isInsightOnlySurface || showManualInsightControls) && (
              <CardHeader
                className={cn(
                  "p-4 md:p-6 pb-2 md:pb-4",
                  isInsightOnlySurface && "px-0 pt-0 pb-3 md:px-0 md:pt-0 md:pb-3",
                )}
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    {!isInsightOnlySurface && (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          {isRenamingTitle ? (
                            <>
                              <input
                                type="text"
                                value={titleDraft}
                                onChange={(e) => setTitleDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    handleSaveTitle();
                                  } else if (e.key === "Escape") {
                                    setTitleDraft(displayName);
                                    setIsRenamingTitle(false);
                                  }
                                }}
                                className="border-border bg-background placeholder:text-muted-foreground focus:ring-primary/40 h-8 w-56 rounded-md border px-2 text-sm focus:ring-2 focus:outline-none"
                                placeholder="Card name"
                              />
                              <Button
                                type="button"
                                size="icon"
                                className="h-8 w-8"
                                onClick={handleSaveTitle}
                                title="Save name"
                              >
                                <CheckIcon className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Cancel rename"
                                onClick={() => {
                                  setTitleDraft(displayName);
                                  setIsRenamingTitle(false);
                                }}
                              >
                                <XIcon className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <CardTitle className="text-lg">{displayName}</CardTitle>
                              {onRename && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                  title="Edit name"
                                  onClick={() => setIsRenamingTitle(true)}
                                >
                                  <PencilIcon className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                        {availableAdAccounts &&
                          availableAdAccounts.length > 0 &&
                          selectedAdAccountIds &&
                          onAdAccountsChange && (
                            <div className="mt-2 flex items-center gap-2">
                              <MultiSelect
                                options={adAccountOptions}
                                values={selectedAdAccountIds}
                                onChange={onAdAccountsChange}
                                placeholder="Chọn tài khoản quảng cáo"
                                className="w-72"
                                showAsTags={false}
                                applyOnClose={true}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-9 shrink-0 text-xs"
                                onClick={() =>
                                  onAdAccountsChange(availableAdAccounts.map((a) => a.id))
                                }
                              >
                                Chọn tất cả
                              </Button>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
                                    >
                                      <InfoIcon className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs whitespace-pre-line p-3 text-xs leading-relaxed">
                                    {adAccountTooltipText}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          )}
                      </>
                    )}
                    {showManualInsightControls && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5"
                          onClick={() => runInsight()}
                          disabled={isInsightDisabled}
                          title={insightDisabledReason || "Generate insight"}
                        >
                          {insightStatus === "loading" ? (
                            <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <SparklesIcon className="h-3.5 w-3.5" />
                          )}
                          {insightStatus === "loading"
                            ? `Insight ${insightElapsedLabel}`
                            : "Insight"}
                        </Button>
                        {canShowTestInsight && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 border-amber-200 hover:border-amber-300 dark:border-amber-900/50"
                            onClick={() => {
                              const testAdAccountId = "301031781327416";
                              const testSuggestions: AnalyzerCampaignSuggestion[] = [
                                {
                                  suggestionId:
                                    "test-301031781327416-120242463410620705-to-120230395923980705",
                                  sourceLevel: "adset",
                                  sourceAdAccountId: testAdAccountId,
                                  sourceCampaignId: null,
                                  sourceAdsetId: "120242463410620705",
                                  sourceAdIds: [],
                                  reason:
                                    "Test matrix 1: launch all ads from source adset into a different target adset.",
                                  batchName: "Test_AllAds_Source_A",
                                  target: {
                                    targetLevel: "adset",
                                    targetAdsetId: "120230395923980705",
                                  },
                                  trigger: {
                                    code: "T1",
                                    label: "Unexploited winner",
                                    severity: "positive",
                                    evidence: "Source A has all-ads coverage and two target rows.",
                                  },
                                },
                                {
                                  suggestionId:
                                    "test-301031781327416-120242463410620705-to-120242463410620705",
                                  sourceLevel: "adset",
                                  sourceAdAccountId: testAdAccountId,
                                  sourceCampaignId: null,
                                  sourceAdsetId: "120242463410620705",
                                  sourceAdIds: [],
                                  reason:
                                    "Test matrix 2: launch all ads from the same source adset into its own target row.",
                                  batchName: "Test_AllAds_Source_A",
                                  target: {
                                    targetLevel: "adset",
                                    targetAdsetId: "120242463410620705",
                                  },
                                  trigger: {
                                    code: "T1",
                                    label: "Unexploited winner",
                                    severity: "positive",
                                    evidence: "Source A has all-ads coverage and two target rows.",
                                  },
                                },
                                {
                                  suggestionId:
                                    "test-301031781327416-120230395923980705-to-120242463410620705",
                                  sourceLevel: "adset",
                                  sourceAdAccountId: testAdAccountId,
                                  sourceCampaignId: null,
                                  sourceAdsetId: "120230395923980705",
                                  sourceAdIds: ["120230395919800705", "120230395926260705"],
                                  reason:
                                    "Test matrix 3: launch two source ads into a different target adset.",
                                  batchName: "Test_TwoAds_Source_B",
                                  target: {
                                    targetLevel: "adset",
                                    targetAdsetId: "120242463410620705",
                                  },
                                  trigger: {
                                    code: "T3",
                                    label: "Selected ads ready",
                                    severity: "neutral",
                                    evidence: "Source B has selected seed ads for launch testing.",
                                  },
                                },
                                {
                                  suggestionId:
                                    "test-301031781327416-120230395923980705-to-120230395923980705",
                                  sourceLevel: "adset",
                                  sourceAdAccountId: testAdAccountId,
                                  sourceCampaignId: null,
                                  sourceAdsetId: "120230395923980705",
                                  sourceAdIds: ["120230395919800705", "120230395926260705"],
                                  reason:
                                    "Test matrix 4: launch the same two source ads into its own target row.",
                                  batchName: "Test_TwoAds_Source_B",
                                  target: {
                                    targetLevel: "adset",
                                    targetAdsetId: "120230395923980705",
                                  },
                                  trigger: {
                                    code: "T3",
                                    label: "Selected ads ready",
                                    severity: "neutral",
                                    evidence: "Source B has selected seed ads for launch testing.",
                                  },
                                },
                              ];
                              const testInsightCard: InsightCardV1 = {
                                schema_version: "v1",
                                title: "UA Situation Card — Simulated Test — 2026-05-25",
                                scope: {
                                  game: "test_game",
                                  geo: "ID",
                                  platform: "iOS",
                                  view_type: viewType,
                                  metric_preset: metricPreset,
                                  date_from: "2026-05-11",
                                  date_to: "2026-05-25",
                                },
                                summary: {
                                  primary_metric: metricPreset,
                                  value: 4.2,
                                  benchmark: 5,
                                  delta_pct: -16,
                                  spend: 420,
                                  installs: 100,
                                  status: "below_target",
                                },
                                situation: [
                                  {
                                    label: "CPI vs cap",
                                    severity: "positive",
                                    text: "Simulated CPI is below cap and ready for matrix launch testing.",
                                  },
                                  {
                                    label: "Coverage",
                                    severity: "neutral",
                                    text: "The test payload covers all-ads and selected-ads source batches across two target adsets.",
                                  },
                                ],
                                opportunities: [
                                  {
                                    trigger: {
                                      code: "T1",
                                      label: "Unexploited winner",
                                      severity: "positive",
                                      evidence:
                                        "Source A has all-ads coverage and two target rows.",
                                    },
                                    title: "Test cross-pollination",
                                    creative: "All ads from Source A",
                                    target_audience: "Target adsets A/B",
                                    rationale:
                                      "Validate visual rendering and Campaign Creator import using the same structured suggestion matrix.",
                                    launch:
                                      "Create campaign from selected Test Insight suggestions.",
                                  },
                                ],
                                actions: [
                                  {
                                    entity_name: "Test source-to-target matrix",
                                    entity_type: "adset",
                                    entity_id: "120242463410620705",
                                    action: "scale",
                                    severity: "positive",
                                    metric_value: 4.2,
                                    benchmark: 5,
                                    driver:
                                      "Synthetic CPI is below benchmark with complete source/target metadata.",
                                    recommendation:
                                      "Use this card to verify visual sections, trigger chip, and suggestion selection.",
                                  },
                                ],
                                notes: [
                                  "Simulated card generated locally by the Test Insight button.",
                                ],
                              };
                              setInsightCachePersistenceEnabled(true);
                              setInsightStatus("success");
                              setInsightCard(testInsightCard);
                              setInsightCache(null);
                              setInsightContent(`### UA Situation Card — Simulated Test — 2026-05-25

This simulated insight verifies Phase B target-adset matrix suggestions.

SUGGESTION | SOURCE ADSET | TARGET ADSET | SOURCE ADS | ACTION
--- | --- | --- | --- | ---
Test Matrix 1 | 120242463410620705 | 120230395923980705 | All ads from adset | CREATE CAMPAIGN
Test Matrix 2 | 120242463410620705 | 120242463410620705 | All ads from adset | CREATE CAMPAIGN
Test Matrix 3 | 120230395923980705 | 120242463410620705 | 120230395919800705, 120230395926260705 | CREATE CAMPAIGN
Test Matrix 4 | 120230395923980705 | 120230395923980705 | 120230395919800705, 120230395926260705 | CREATE CAMPAIGN`);
                              setInsightSuggestions(testSuggestions);
                              setSelectedSuggestionIds(new Set());
                              setInsightError("");
                              setInsightUpdatedAt(new Date().toISOString());
                              toast.success("Simulated test insight loaded successfully!");
                            }}
                          >
                            <SparklesIcon className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
                            Test Insight
                          </Button>
                        )}
                        <Popover
                          open={insightHistoryOpen}
                          onOpenChange={handleInsightHistoryOpenChange}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Insight history"
                              aria-label="Insight history"
                            >
                              <ClockIcon className="h-3.5 w-3.5" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent align="start" className="w-80 p-0">
                            <div className="border-b px-3 py-2">
                              <p className="text-sm font-medium">Recent insights</p>
                              <p className="text-muted-foreground text-xs">
                                Same game · last 7 days
                              </p>
                            </div>
                            <div className="max-h-80 overflow-y-auto p-2">
                              {insightHistoryStatus === "loading" && (
                                <div className="text-muted-foreground flex items-center gap-2 px-2 py-3 text-sm">
                                  <Loader2Icon className="h-4 w-4 animate-spin" />
                                  Loading history...
                                </div>
                              )}
                              {insightHistoryStatus === "error" && (
                                <div className="space-y-2 px-2 py-3">
                                  <p className="text-destructive text-sm">
                                    {insightHistoryError || "Không tải được lịch sử insight."}
                                  </p>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7"
                                    onClick={() => loadInsightHistory()}
                                  >
                                    Retry
                                  </Button>
                                </div>
                              )}
                              {insightHistoryStatus === "success" &&
                                insightHistoryItems.length === 0 && (
                                  <div className="text-muted-foreground px-2 py-3 text-sm">
                                    No insights in the last 7 days.
                                  </div>
                                )}
                              {insightHistoryStatus === "success" &&
                                insightHistoryItems.length > 0 && (
                                  <div className="space-y-1">
                                    {insightHistoryItems.map((run) => {
                                      const isRunnable = run.status === "success";
                                      const isLoadingRun = loadingInsightRunId === run.run_id;
                                      return (
                                        <button
                                          key={run.run_id}
                                          type="button"
                                          className={cn(
                                            "w-full rounded-md px-2 py-2 text-left transition-colors",
                                            isRunnable
                                              ? "hover:bg-muted/70"
                                              : "cursor-not-allowed opacity-60",
                                          )}
                                          disabled={!isRunnable || Boolean(loadingInsightRunId)}
                                          onClick={() => loadInsightRun(run.run_id)}
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-medium">
                                              {run.title || run.run_id}
                                            </span>
                                            <Badge variant="outline" className="h-5 shrink-0">
                                              {run.status}
                                            </Badge>
                                          </div>
                                          <p className="text-muted-foreground mt-1 truncate text-xs">
                                            {formatInsightRunScope(run)}
                                          </p>
                                          <div className="text-muted-foreground mt-1 flex items-center justify-between gap-2 text-xs">
                                            <span>{formatInsightRunTime(run)}</span>
                                            <span>{run.suggestions_count} suggestions</span>
                                          </div>
                                          {isLoadingRun && (
                                            <div className="text-muted-foreground mt-1 flex items-center gap-1.5 text-xs">
                                              <Loader2Icon className="h-3 w-3 animate-spin" />
                                              Loading run...
                                            </div>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                            </div>
                          </PopoverContent>
                        </Popover>
                        {insightStatus === "success" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => runInsight({ skipCache: true })}
                            title="Regenerate insight"
                            aria-label="Regenerate insight"
                          >
                            <RefreshCwIcon className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {isInsightDisabled && (
                          <span className="text-muted-foreground text-xs">
                            {insightDisabledReason}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {showAnalysisSurface && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder={`Search ${viewType} name...`}
                        value={searchName}
                        onChange={(e) => setSearchName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setSearchNameSubmitted(searchName);
                            setCurrentPage(1);
                          }
                        }}
                        className="border-border bg-background placeholder:text-muted-foreground focus:ring-primary/40 h-9 w-55 rounded-md border px-3 text-sm focus:ring-2 focus:outline-none"
                      />
                      <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                        <SelectTrigger className="w-35">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="campaign">Campaign</SelectItem>
                          <SelectItem value="adset">Ad Set</SelectItem>
                          <SelectItem value="ad">Ad</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={metricPreset}
                        onValueChange={(v: MetricPreset) => setMetricPreset(v)}
                      >
                        <SelectTrigger className="w-37.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cpi">CPI-view</SelectItem>
                          <SelectItem value="roas">ROAS-view</SelectItem>
                        </SelectContent>
                      </Select>
                      {metricPreset === "roas" && (
                        <ColumnPicker
                          cols={ROAS_ALL_COLS}
                          visibleCols={roasVisibleCols}
                          onChange={updateRoasCols}
                        />
                      )}
                      {metricPreset === "cpi" && (
                        <ColumnPicker
                          cols={CPI_ALL_COLS}
                          visibleCols={cpiVisibleCols}
                          onChange={updateCpiCols}
                        />
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            title="Card actions"
                          >
                            <EllipsisIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onClick={() => {
                              setIsTableExpanded(true);
                              setRawExpandedData([]);
                              setExpandedPages(new Set([1]));
                            }}
                          >
                            <Maximize2Icon className="mr-2 h-4 w-4" />
                            Zoom table
                          </DropdownMenuItem>
                          {onRename && !isRenamingTitle && (
                            <DropdownMenuItem onClick={() => setIsRenamingTitle(true)}>
                              <PencilIcon className="mr-2 h-4 w-4" />
                              Edit name
                            </DropdownMenuItem>
                          )}
                          {canClone && (
                            <DropdownMenuItem onClick={() => onClone?.(instanceId)}>
                              <PlusIcon className="mr-2 h-4 w-4" />
                              Clone
                            </DropdownMenuItem>
                          )}
                          {canDelete && onDelete && (
                            <DropdownMenuItem
                              onClick={() => onDelete(instanceId)}
                              className="text-destructive focus:text-destructive"
                            >
                              <XIcon className="mr-2 h-4 w-4" />
                              Remove
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </div>
              </CardHeader>
            )}
            <CardContent
              className={cn(
                "space-y-6 p-2.5 sm:p-4 md:p-6 pt-0 sm:pt-0 md:pt-0",
                isInsightOnlySurface && "space-y-0 p-0 sm:p-0 md:p-0",
              )}
            >
              {/* AI Summary Section */}
              {showAnalysisSurface && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3" hidden>
                  {/* What's Working Card */}
                  <Card className="border-emerald-500/30 bg-emerald-500/5">
                    <Collapsible
                      open={expandedCard === "working"}
                      onOpenChange={() => toggleCard("working")}
                    >
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-sm text-emerald-400">
                          {/* sparkle indicator */}
                          <div className="relative h-4 w-4">
                            <div className="absolute inset-0 rounded-full bg-emerald-400/30" />
                            <div className="absolute inset-1 rounded-full bg-emerald-400" />
                          </div>
                          What&apos;s Working
                          {customGroups.length > 0 && (
                            <Badge
                              variant="secondary"
                              className="ml-auto flex items-center text-xs"
                            >
                              {/* layers / count indicator */}
                              <div className="relative mr-1 h-3 w-3">
                                <div className="bg-muted-foreground/40 absolute inset-0 rounded-sm" />
                                <div className="bg-muted-foreground absolute inset-0.5 rounded-sm" />
                              </div>
                              {customGroups.length}
                            </Badge>
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {overallAiLoading ? (
                          <div className="text-muted-foreground flex items-center gap-2">
                            {/* spinner */}
                            <div className="border-muted-foreground/30 border-t-muted-foreground h-4 w-4 animate-spin rounded-full border-2" />
                            <span className="text-sm">Analyzing...</span>
                          </div>
                        ) : (
                          <>
                            <p className="text-muted-foreground text-sm">
                              {overallAiSummary?.working}
                            </p>

                            <CollapsibleTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-auto w-full justify-between p-2 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300"
                              >
                                <span className="text-xs font-medium">
                                  View optimization actions
                                </span>

                                {/* chevron */}
                                <div
                                  className={`h-3 w-3 border-r-2 border-b-2 border-current transition-transform ${
                                    expandedCard === "working" ? "-rotate-135" : "rotate-45"
                                  }`}
                                />
                              </Button>
                            </CollapsibleTrigger>

                            <CollapsibleContent className="space-y-2">
                              <div className="space-y-2 border-t border-emerald-500/20 pt-3">
                                {overallAiSummary?.workingActions?.map((action, idx) => (
                                  <div
                                    key={idx}
                                    className="text-muted-foreground hover:text-foreground group flex cursor-pointer items-start gap-2 text-sm transition-colors"
                                  >
                                    {/* check indicator */}
                                    <div className="mt-1 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border border-emerald-400">
                                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                    </div>

                                    <span className="group-hover:underline">{action}</span>
                                  </div>
                                ))}
                              </div>
                            </CollapsibleContent>
                          </>
                        )}
                      </CardContent>
                    </Collapsible>
                  </Card>

                  {/* What's Churning Card */}
                  <Card className="border-destructive/30 bg-destructive/5">
                    <Collapsible
                      open={expandedCard === "churning"}
                      onOpenChange={() => toggleCard("churning")}
                    >
                      <CardHeader className="pb-2">
                        <CardTitle className="text-destructive flex items-center gap-2 text-sm">
                          {/* alert indicator */}
                          <div className="relative h-4 w-4 shrink-0">
                            <div className="border-destructive/60 absolute inset-0 rotate-45 border" />
                            <div className="bg-destructive absolute inset-1 rounded-sm" />
                          </div>
                          What&apos;s Churning
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-3">
                        {overallAiLoading ? (
                          <div className="text-muted-foreground flex items-center gap-2">
                            {/* spinner */}
                            <div className="border-muted-foreground/30 border-t-muted-foreground h-4 w-4 animate-spin rounded-full border-2" />
                            <span className="text-sm">Analyzing...</span>
                          </div>
                        ) : (
                          <>
                            <p className="text-muted-foreground text-sm">
                              {overallAiSummary?.churning}
                            </p>

                            <CollapsibleTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive/80 hover:bg-destructive/10 h-auto w-full justify-between p-2"
                              >
                                <span className="text-xs font-medium">
                                  View optimization actions
                                </span>

                                {/* chevron */}
                                <div
                                  className={`h-3 w-3 border-r-2 border-b-2 border-current transition-transform ${
                                    expandedCard === "churning" ? "-rotate-135" : "rotate-45"
                                  }`}
                                />
                              </Button>
                            </CollapsibleTrigger>

                            <CollapsibleContent className="space-y-2">
                              <div className="border-destructive/20 space-y-2 border-t pt-3">
                                {overallAiSummary?.churningActions?.map((action, idx) => (
                                  <div
                                    key={idx}
                                    className="text-muted-foreground hover:text-foreground group flex cursor-pointer items-start gap-2 text-sm transition-colors"
                                  >
                                    {/* action marker */}
                                    <div className="bg-destructive mt-1 h-3 w-3 shrink-0 rounded-sm" />

                                    <span className="group-hover:underline">{action}</span>
                                  </div>
                                ))}
                              </div>
                            </CollapsibleContent>
                          </>
                        )}
                      </CardContent>
                    </Collapsible>
                  </Card>

                  {/* Creative Direction Card */}
                  <Card className="border-primary/30 bg-primary/5">
                    <Collapsible
                      open={expandedCard === "direction"}
                      onOpenChange={() => toggleCard("direction")}
                    >
                      <CardHeader className="pb-2">
                        <CardTitle className="text-primary flex items-center gap-2 text-sm">
                          {/* lightbulb indicator */}
                          <div className="relative h-4 w-4 shrink-0">
                            <div className="bg-primary/20 absolute inset-0 rounded-full" />
                            <div className="bg-primary absolute inset-1 rounded-full" />
                          </div>
                          Creative Direction
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-3">
                        {overallAiLoading ? (
                          <div className="text-muted-foreground flex items-center gap-2">
                            {/* spinner */}
                            <div className="border-muted-foreground/30 border-t-muted-foreground h-4 w-4 animate-spin rounded-full border-2" />
                            <span className="text-sm">Analyzing...</span>
                          </div>
                        ) : (
                          <>
                            <p className="text-muted-foreground text-sm">
                              {overallAiSummary?.direction}
                            </p>

                            <CollapsibleTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-primary hover:text-primary/80 hover:bg-primary/10 h-auto w-full justify-between p-2"
                              >
                                <span className="text-xs font-medium">
                                  View optimization actions
                                </span>

                                {/* chevron */}
                                <div
                                  className={`h-3 w-3 border-r-2 border-b-2 border-current transition-transform ${
                                    expandedCard === "direction" ? "-rotate-135" : "rotate-45"
                                  }`}
                                />
                              </Button>
                            </CollapsibleTrigger>

                            <CollapsibleContent className="space-y-2">
                              <div className="border-primary/20 space-y-2 border-t pt-3">
                                {overallAiSummary?.directionActions?.map((action, idx) => (
                                  <div
                                    key={idx}
                                    className="text-muted-foreground hover:text-foreground group flex cursor-pointer items-start gap-2 text-sm transition-colors"
                                  >
                                    {/* action marker */}
                                    <div className="bg-primary mt-1 h-3 w-3 shrink-0 rounded-full" />

                                    <span className="group-hover:underline">{action}</span>
                                  </div>
                                ))}
                              </div>
                            </CollapsibleContent>
                          </>
                        )}
                      </CardContent>
                    </Collapsible>
                  </Card>
                </div>
              )}

              {showInsightSurface && (surface === "insight" || insightStatus !== "idle") && (
                <div
                  className={cn(
                    "rounded-md border border-border/60 bg-muted/30 p-3",
                    isInsightOnlySurface && "rounded-none border-0 bg-transparent p-0",
                  )}
                >
                  {!isInsightOnlySurface && (
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <SparklesIcon className="h-4 w-4 text-amber-500" />
                        <p className="text-sm font-semibold">Insight</p>
                        {insightUpdatedAt && (
                          <span className="text-muted-foreground text-xs">
                            {new Date(insightUpdatedAt).toLocaleString()}
                          </span>
                        )}
                        {insightCache && (
                          <Badge variant="outline" className="h-5 text-xs">
                            {insightCache.hit ? "Cached" : insightCache.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                  {isInsightOnlySurface && (insightUpdatedAt || insightCache) && (
                    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {insightUpdatedAt && (
                        <span>Generated {new Date(insightUpdatedAt).toLocaleString()}</span>
                      )}
                      {insightCache && (
                        <Badge variant="outline" className="h-5 text-xs">
                          {insightCache.hit ? "Cached" : insightCache.status}
                        </Badge>
                      )}
                    </div>
                  )}

                  {insightStatus === "loading" && (
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                      <Loader2Icon className="h-4 w-4 animate-spin" />
                      <span>
                        {insightLoadingLabel}... {insightElapsedLabel}
                      </span>
                    </div>
                  )}

                  {insightStatus === "idle" && !isInsightDisabled && (
                    <div className="text-muted-foreground text-sm">Preparing insight...</div>
                  )}

                  {insightStatus === "success" && (
                    <div className={cn("space-y-3", isInsightOnlySurface && "space-y-4")}>
                      {insightSuggestions.length > 0 && (
                        <div
                          className={cn(
                            "rounded-md border bg-background p-2.5",
                            isInsightOnlySurface && "rounded-md border-border/60",
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Checkbox
                                checked={selectedSuggestionIds.size === insightSuggestions.length}
                                onCheckedChange={(checked) =>
                                  toggleAllStructuredSuggestions(Boolean(checked))
                                }
                              />
                              <div>
                                <p className="text-sm font-medium">Campaign suggestions</p>
                                <p className="text-muted-foreground text-xs">
                                  {selectedSuggestionIds.size}/{insightSuggestions.length} selected
                                </p>
                              </div>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              className="h-8 gap-1.5 px-3"
                              disabled={selectedStructuredSuggestions.length === 0}
                              onClick={handleCreateCampaignFromStructuredSuggestions}
                            >
                              <PlusIcon className="h-3.5 w-3.5" />
                              Create Campaign
                            </Button>
                          </div>
                          <div className="mt-2 grid gap-2 md:grid-cols-2">
                            {insightSuggestions.map((suggestion) => {
                              const selected = selectedSuggestionIds.has(suggestion.suggestionId);
                              const batchLabel =
                                formatSuggestionBatchName(suggestion.batchName) || "Creative batch";
                              const sourceResolved = isSuggestionSourceResolved(suggestion);
                              const trigger = suggestion.trigger;
                              const suggestionTitle =
                                batchLabel || trigger?.label || "Creative batch";
                              const technicalHint = formatSuggestionTechnicalHint(suggestion);
                              return (
                                <label
                                  key={suggestion.suggestionId}
                                  className={cn(
                                    "flex cursor-pointer gap-2.5 rounded-md border px-3 py-2.5 transition-colors",
                                    selected ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                                    !sourceResolved && "cursor-not-allowed opacity-60",
                                  )}
                                >
                                  <Checkbox
                                    checked={selected}
                                    disabled={!sourceResolved}
                                    onCheckedChange={(checked) =>
                                      toggleStructuredSuggestion(
                                        suggestion.suggestionId,
                                        Boolean(checked),
                                      )
                                    }
                                    className="mt-0.5"
                                  />
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-start gap-2">
                                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                                        <span className="truncate text-sm font-medium">
                                          {suggestionTitle}
                                        </span>
                                        {trigger && (
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "h-5 border",
                                              insightSeverityClass(trigger.severity),
                                            )}
                                            title={trigger.label}
                                          >
                                            {trigger.code}
                                          </Badge>
                                        )}
                                        <Badge variant="secondary" className="h-5">
                                          {suggestion.sourceAdIds.length > 0
                                            ? `${suggestion.sourceAdIds.length} seed ads`
                                            : "all ads from adset"}
                                        </Badge>
                                      </div>
                                      {technicalHint && (
                                        <TooltipProvider>
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="ml-auto h-5 w-5 shrink-0 text-muted-foreground hover:text-foreground"
                                                aria-label="Suggestion details"
                                                data-technical-hint={technicalHint}
                                                onClick={(event) => {
                                                  event.preventDefault();
                                                  event.stopPropagation();
                                                }}
                                              >
                                                <InfoIcon className="h-3 w-3" />
                                              </Button>
                                            </TooltipTrigger>
                                            <TooltipContent className="max-w-sm whitespace-pre-line p-3 text-xs leading-relaxed">
                                              {technicalHint}
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      )}
                                    </div>
                                    {suggestion.reason && (
                                      <p className="line-clamp-1 text-xs">{suggestion.reason}</p>
                                    )}
                                    {!sourceResolved && (
                                      <p className="text-destructive text-xs">
                                        Source adset unresolved; regenerate insight
                                      </p>
                                    )}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {insightCard ? (
                        <InsightCardView card={insightCard} contentOnly={isInsightOnlySurface} />
                      ) : (
                        <MarkdownRenderer
                          content={insightContent}
                          className="text-sm leading-6"
                          onInsightClick={handleViewFacebook}
                          onBulkCreateCampaign={handleBulkCreateCampaign}
                        />
                      )}
                    </div>
                  )}

                  {insightStatus === "error" && (
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-destructive text-sm">
                        {insightError || "Insight failed."}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7"
                        onClick={() => runInsight({ skipCache: true })}
                      >
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {showAnalysisSurface && (
                <>
                  {/* Row Grouping Manager */}
                  <RowGroupingManager
                    data={filteredData}
                    selectedRows={selectedRows}
                    onSelectionChange={setSelectedRows}
                    groups={customGroups}
                    onCreateGroup={handleCreateGroup}
                    onRemoveGroup={handleRemoveGroup}
                    onViewGroupDetails={setViewingGroup}
                  />

                  {/* Creative Table */}
                  <div className="relative">
                    <div className="w-full overflow-x-auto whitespace-nowrap">
                      <div className="border-border/50 rounded-md border">
                        <Table className="border-collapse">
                          <TableHeader>
                            <TableRow className="hover:bg-muted">
                              <TableHead className="bg-card sticky left-0 z-20 w-8"></TableHead>
                              <TableHead
                                className="bg-card sticky z-20 w-10"
                                style={{ left: 32 }}
                              ></TableHead>
                              <ResizableNameHeader
                                label={`${viewType.charAt(0).toUpperCase() + viewType.slice(1)} Name`}
                                width={nameColWidths.name}
                                onWidthChange={(w) => updateNameColWidth("name", w)}
                                align="left"
                                column="name"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 72 }}
                              />
                              <ResizableNameHeader
                                label={`Status`}
                                width={nameColWidths.status}
                                onWidthChange={(w) => updateNameColWidth("status", w)}
                                align="left"
                                column="status"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 72 + nameColWidths.name }}
                              />
                              {metricPreset === "cpi" && (
                                <CpiMetricHeaders
                                  visibleCols={cpiVisibleCols}
                                  sortState={sortState}
                                  onSort={handleSort}
                                />
                              )}
                              {metricPreset === "roas" && (
                                <RoasMetricHeaders
                                  visibleCols={roasVisibleCols}
                                  sortState={sortState}
                                  onSort={handleSort}
                                />
                              )}
                              <TableHead className="bg-card border-border/50 sticky right-0 z-20 w-16 border-l">
                                Actions
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {normalViewData.length === 0 ? (
                              <TableRow>
                                <TableCell
                                  colSpan={getColSpan()}
                                  className="text-muted-foreground py-8 text-center"
                                >
                                  No creatives match the selected filters
                                </TableCell>
                              </TableRow>
                            ) : (
                              normalViewData.map((item) => {
                                const isRowExpanded = expandedRows.has(item.id);
                                const isSelected = selectedRows.has(item.id);
                                const isCustomGroup = customGroups.some(
                                  (group) => group.id === item.id,
                                );

                                return (
                                  <Fragment key={item.id}>
                                    {/* MAIN ROW */}
                                    <TableRow
                                      className={`hover:bg-muted/20 group ${isSelected ? "bg-primary/10" : ""}`}
                                    >
                                      <TableCell className="bg-card group-hover:bg-muted sticky left-0 z-10 w-8 !pr-2">
                                        <Checkbox
                                          checked={isSelected}
                                          onCheckedChange={() => toggleRowSelection(item.id)}
                                          disabled={isCustomGroup}
                                        />
                                      </TableCell>

                                      <TableCell
                                        className="bg-card group-hover:bg-muted sticky z-10 w-10"
                                        style={{ left: 32 }}
                                      >
                                        <RowExpandedButton
                                          toggleRow={toggleRow}
                                          isRowExpanded={isRowExpanded}
                                          itemId={item.id}
                                        />
                                      </TableCell>

                                      <TableCell
                                        className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden font-medium"
                                        style={{
                                          left: 72,
                                          width: nameColWidths.name,
                                          minWidth: nameColWidths.name,
                                          maxWidth: nameColWidths.name,
                                        }}
                                      >
                                        <div className="flex items-center gap-2">
                                          {isCustomGroup && (
                                            <div className="relative h-4 w-4 shrink-0">
                                              <div className="bg-primary/40 absolute inset-0 rounded-sm" />
                                              <div className="bg-primary absolute inset-0.75 rounded-sm" />
                                            </div>
                                          )}
                                          <TruncatedText text={item.name} />
                                        </div>
                                      </TableCell>

                                      <TableCell
                                        className="bg-card group-hover:bg-muted sticky z-10 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
                                        style={{
                                          left: 72 + nameColWidths.name,
                                          width: nameColWidths.status,
                                          minWidth: nameColWidths.status,
                                          maxWidth: nameColWidths.status,
                                        }}
                                      >
                                        <div className="w-full flex items-center justify-start overflow-hidden">
                                          {getStatusBadge(item.status)}
                                        </div>
                                      </TableCell>

                                      {metricPreset === "cpi" && (
                                        <CpiMetricCells
                                          metric={item}
                                          visibleCols={cpiVisibleCols}
                                        />
                                      )}
                                      {metricPreset === "roas" && (
                                        <RoasMetricCells
                                          metric={item}
                                          visibleCols={roasVisibleCols}
                                        />
                                      )}

                                      <TableCell className="bg-card group-hover:bg-muted border-border/50 sticky right-0 z-20 border-l text-center">
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <EllipsisIcon className="h-8 w-8 p-0 hover:cursor-pointer" />
                                          </DropdownMenuTrigger>

                                          <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                              className="gap-2"
                                              hidden={viewType === "campaign"}
                                              onClick={() => handleShowBreakdown(item)}
                                            >
                                              <ExternalLinkIcon className="h-4 w-4" />
                                              Show Details
                                            </DropdownMenuItem>

                                            <DropdownMenuItem
                                              className="gap-2"
                                              hidden={viewType !== "campaign"}
                                              onClick={() => handleActionImmediately(item)}
                                            >
                                              <SettingsIcon className="h-4 w-4" />
                                              Action immediately
                                            </DropdownMenuItem>

                                            <DropdownMenuItem
                                              className="gap-2"
                                              hidden={viewType !== "campaign"}
                                              onClick={() => handleViewFacebook(item.campaign_id)}
                                            >
                                              <ExternalLinkIcon className="h-4 w-4" />
                                              Redirect to Ads Manager
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      </TableCell>
                                    </TableRow>

                                    {/* EXPANDED ROW */}
                                    {isRowExpanded && (
                                      <TableRow className="bg-muted/30">
                                        <TableCell
                                          colSpan={metricPreset === "cpi" ? 11 : 24}
                                          className="p-0"
                                        >
                                          <div className="border-border border-t p-4 px-0">
                                            <div className="sticky left-0 mb-2 inline-block px-4">
                                              <p className="text-muted-foreground text-xs font-medium">
                                                Day by Day Performance
                                              </p>
                                            </div>
                                            <div className="border-border bg-card rounded-lg border">
                                              {renderDayByDayTable(item.id, false)}
                                            </div>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    )}
                                  </Fragment>
                                );
                              })
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  </div>

                  <div className="text-muted-foreground flex items-center justify-between text-sm">
                    <span>
                      Showing {normalViewData.length} {viewType}
                      {normalViewData.length > 1 ? "s" : ""}
                    </span>
                    <div className="flex gap-4">
                      <span className="flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-emerald-500" /> Active:{" "}
                        {normalViewData.filter((c) => c.status?.toLowerCase() === "active").length}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="bg-muted-foreground h-2 w-2 rounded-full" /> Paused:{" "}
                        {normalViewData.filter((c) => c.status?.toLowerCase() === "paused").length}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="bg-destructive h-2 w-2 rounded-full" /> Others:{" "}
                        {
                          normalViewData.filter(
                            (c) =>
                              c.status?.toLowerCase() !== "active" &&
                              c.status?.toLowerCase() !== "paused",
                          ).length
                        }
                      </span>
                    </div>
                  </div>
                </>
              )}
            </CardContent>

            {showAnalysisSurface && (
              <CardFooter className="mx-auto flex w-fit flex-col items-center p-4 md:p-6 pt-0 sm:pt-0 md:pt-0">
                <PaginationComponent
                  currentPage={currentPage}
                  totalPages={data?.metadata?.total_pages || 1}
                  totalItems={data?.metadata?.total || 0}
                  onPageChange={setCurrentPage}
                />
              </CardFooter>
            )}
          </Card>

          {/* Group Details Dialog */}
          <GroupDetailsDialog
            group={viewingGroup}
            data={filteredData}
            onClose={() => setViewingGroup(null)}
            formatCurrency={formatCurrency}
            formatPercent={formatPercent}
            formatNumber={formatNumber}
            getMetrics={(item) => ({
              spending: item.cpd * item.installs,
              cpd: item.cpd,
              roas7: item.roas_7,
              cv7: item.cv_7,
            })}
          />

          {/* Breakdown Dialog */}
          <BreakdownDialog
            open={breakdownDialogOpen}
            onOpenChange={setBreakdownDialogOpen}
            targetItem={selectedForBreakdown}
            groupMemberIds={
              selectedForBreakdown ? getBreakdownMemberIds(selectedForBreakdown.id) : []
            }
            groupLevel={viewType}
            metricPreset={metricPreset}
            filters={filters}
            dateRange={dateRange}
          />

          <AdjustCreativeDialog
            open={adjustDialogOpen}
            onOpenChange={setAdjustDialogOpen}
            item={selectedItem}
            viewType={viewType}
            onActionComplete={handleActionComplete}
            onOpenBulkEdit={handleOpenBulkEdit}
          />

          {selectedItem && openBulkSection !== "" && (
            <BulkEdit
              workspaceCode={workspaceCode}
              adAccountId={adAccountId}
              handleUpdateBulkEdit={handleUpdateBulkEdit}
              openBulkSection={openBulkSection}
              setOpenBulkSection={setOpenBulkSection}
              selectedCampaignIds={getBreakdownMemberIds(selectedItem.id)}
              isLoadingQueue={isLoadingQueue}
              limitBudgetCampaignInput={limitBudgetCampaignInput}
            />
          )}
        </section>
      )}
    </>
  );
};

export default CreativeAnalysis;
