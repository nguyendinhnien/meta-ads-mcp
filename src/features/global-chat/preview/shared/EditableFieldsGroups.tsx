"use client";

import { useMemo, useState, type ReactNode } from "react";
import { LockIcon, PlayIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";
import { entityIndex, entityOfPath, formatCurrency, humanizeFieldPath, isCurrencyPath } from "./field-labels";

type GroupKey = "campaigns" | "adsets" | "ads" | "other";
type Row = [FieldPath, EditableFieldSpec];
type GroupBucket = { main: Map<number, Row[]>; auto: Row[] };

interface Props {
  fields: Record<FieldPath, EditableFieldSpec>;
  fieldErrors: Record<FieldPath, string | undefined>;
  changedPaths?: string[];
  // Callbacks retained for API stability; A2 render is read-only so they
  // are not invoked. A3 reintroduces editable widgets that will call
  // these for local edits + validate round-trip.
  onEdit: (path: FieldPath, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: FieldPath) => void;
  onLockedClick: (path: FieldPath) => void;
}

const GROUP_LABELS: Record<GroupKey, string> = {
  campaigns: "Campaign",
  adsets: "Adsets",
  ads: "Ads",
  other: "Other",
};

const ADSET_NESTED_AD_RE = /adsets\[(\d+)\]\.ads\[\d+\]/;
const ANY_ADS_INDEX_RE = /(?:^|\.)ads\[(\d+)\]/;
const CREATIVE_THUMB_RE = /^((?:.+\.)?ads\[\d+\])\.creative_thumb_url$/;
const CREATIVE_MEDIA_TYPE_RE = /^((?:.+\.)?ads\[\d+\])\.creative_media_type$/;
const CREATIVE_REF_RE = /^((?:.+\.)?ads\[(\d+)\])\.creative_ref$/;
const ADSET_DAILY_BUDGET_RE = /^(?:campaigns\[(\d+)\]\.)?adsets\[\d+\]\.daily_budget$/;
const CAMPAIGN_DAILY_BUDGET_RE = /^campaigns\[(\d+)\]\.daily_budget$/;

function resolveValue(spec: EditableFieldSpec): unknown {
  return spec.locked_display_current ?? spec.current_value ?? spec.agent_suggested_value;
}

function formatRawValue(path: FieldPath, value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Active" : "Paused";
  if (typeof value === "number") {
    return isCurrencyPath(path) ? formatCurrency(value) : value.toLocaleString();
  }
  if (isCurrencyPath(path) && typeof value === "string") {
    const n = Number(value);
    if (Number.isFinite(n)) return formatCurrency(n);
  }
  return String(value);
}

function formatValue(path: FieldPath, spec: EditableFieldSpec): string {
  return formatRawValue(path, resolveValue(spec));
}

function isLocked(spec: EditableFieldSpec): boolean {
  return spec.edit_widget === "locked_display" || Boolean(spec.lock_reason);
}

function hasDisplayableValue(spec: EditableFieldSpec): boolean {
  const v = resolveValue(spec);
  return v !== null && v !== undefined;
}

type AdCreativeMeta = { thumbUrl: string; mediaType: "image" | "video" };

// Keys by full ad-path prefix (not numeric index): nested artifacts can have
// `adsets[0].ads[0]` and `adsets[1].ads[0]` simultaneously — index alone
// would collide and lose all but the last meta entry.
function pairAdCreativeMeta(rows: Row[]): {
  entries: Row[];
  adCreativeMeta: Map<string, AdCreativeMeta>;
} {
  const adCreativeMeta = new Map<string, AdCreativeMeta>();
  const entries: Row[] = [];

  for (const [path, spec] of rows) {
    const tm = path.match(CREATIVE_THUMB_RE);
    if (tm) {
      const key = tm[1];
      const current = adCreativeMeta.get(key) ?? { thumbUrl: "", mediaType: "image" as const };
      const raw = resolveValue(spec);
      adCreativeMeta.set(key, { ...current, thumbUrl: typeof raw === "string" ? raw : "" });
      continue;
    }
    const mm = path.match(CREATIVE_MEDIA_TYPE_RE);
    if (mm) {
      const key = mm[1];
      const current = adCreativeMeta.get(key) ?? { thumbUrl: "", mediaType: "image" as const };
      const raw = resolveValue(spec);
      adCreativeMeta.set(key, { ...current, mediaType: raw === "video" ? "video" : "image" });
      continue;
    }
    entries.push([path, spec]);
  }
  return { entries, adCreativeMeta };
}

// 1. Nested under an adset (`…adsets[N].ads[M]…`) → parent is N.
// 2. Otherwise (flat `ads[M]` or campaign-scoped `campaigns[X].ads[M]`):
//    1:1 index match against known adsets, or the sole adset when only one
//    exists. Returns null when no plausible parent is found, sending the ad
//    to the "Ads (unassigned)" fallback.
function parentAdsetOfAd(path: string, knownAdsetIndices: Set<number>): number | null {
  const nested = path.match(ADSET_NESTED_AD_RE);
  if (nested) {
    const n = Number(nested[1]);
    return knownAdsetIndices.has(n) ? n : null;
  }
  const flat = path.match(ANY_ADS_INDEX_RE);
  if (flat) {
    const adIdx = Number(flat[1]);
    if (knownAdsetIndices.has(adIdx)) return adIdx;
    if (knownAdsetIndices.size === 1) {
      return knownAdsetIndices.values().next().value as number;
    }
  }
  return null;
}

export function EditableFieldsGroups({ fields, changedPaths }: Props) {
  // Reveal-key namespaces: `group-${GroupKey}`, `ads-parent-${idx}`, `ads-orphan`.
  const [revealOpen, setRevealOpen] = useState<Record<string, boolean>>({});
  const toggleReveal = (key: string) =>
    setRevealOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const { entries, adCreativeMeta } = useMemo(
    () => pairAdCreativeMeta(Object.entries(fields) as Row[]),
    [fields],
  );
  const changed = useMemo(() => new Set(changedPaths ?? []), [changedPaths]);

  // Campaign-level daily_budget is usually empty because budget lives on adsets;
  // surface a derived total so the campaign row reads as $X instead of "—".
  const campaignBudgetSums = useMemo(() => {
    const sums = new Map<number, number>();
    for (const [path, spec] of entries) {
      const m = path.match(ADSET_DAILY_BUDGET_RE);
      if (!m) continue;
      const campIdx = m[1] !== undefined ? Number(m[1]) : 0;
      const raw =
        typeof spec.current_value === "number" ? spec.current_value :
        typeof spec.agent_suggested_value === "number" ? spec.agent_suggested_value :
        null;
      if (raw === null) continue;
      sums.set(campIdx, (sums.get(campIdx) ?? 0) + raw);
    }
    return sums;
  }, [entries]);

  function derivedCampaignBudget(path: FieldPath): number | null {
    const m = path.match(CAMPAIGN_DAILY_BUDGET_RE);
    if (!m) return null;
    return campaignBudgetSums.get(Number(m[1])) ?? null;
  }

  const buckets = useMemo<Record<GroupKey, GroupBucket>>(() => {
    const acc: Record<GroupKey, GroupBucket> = {
      campaigns: { main: new Map(), auto: [] },
      adsets: { main: new Map(), auto: [] },
      ads: { main: new Map(), auto: [] },
      other: { main: new Map(), auto: [] },
    };
    for (const [path, spec] of entries) {
      const g = entityOfPath(path);
      if (spec.lock_reason === "auto_generated") {
        acc[g].auto.push([path, spec]);
        continue;
      }
      // Drop empty rows from the receipt unless locked or a derived value
      // can fill in (e.g. campaign daily_budget rolled up from adsets).
      if (
        !isLocked(spec) &&
        !hasDisplayableValue(spec) &&
        derivedCampaignBudget(path) === null
      ) {
        continue;
      }
      const idx = entityIndex(path) ?? 0;
      const list = acc[g].main.get(idx) ?? [];
      list.push([path, spec]);
      acc[g].main.set(idx, list);
    }
    return acc;
  }, [entries, campaignBudgetSums]);

  // entityIndex returns the deepest segment, so nested paths like
  // `adsets[0].ads[0]` and `adsets[1].ads[0]` collapse into bucket key 0
  // even though they belong to different adsets — partition each row by its
  // own path here, not a sample, so ads land under the correct parent.
  const { adsByParent, orphanAds, adsAutoByParent, orphanAdsAuto } = useMemo(() => {
    const adsetIndices = new Set(buckets.adsets.main.keys());
    const byParent = new Map<number, Map<number, Row[]>>();
    const orphans = new Map<number, Row[]>();
    const autoByParent = new Map<number, Row[]>();
    const orphansAuto: Row[] = [];

    const placeRow = (parent: number | null, adIdx: number, row: Row) => {
      if (parent !== null) {
        if (!byParent.has(parent)) byParent.set(parent, new Map());
        const subMap = byParent.get(parent)!;
        const list = subMap.get(adIdx) ?? [];
        list.push(row);
        subMap.set(adIdx, list);
      } else {
        const list = orphans.get(adIdx) ?? [];
        list.push(row);
        orphans.set(adIdx, list);
      }
    };

    for (const [adIdx, rows] of buckets.ads.main) {
      for (const row of rows) {
        placeRow(parentAdsetOfAd(row[0], adsetIndices), adIdx, row);
      }
    }
    for (const row of buckets.ads.auto) {
      const parent = parentAdsetOfAd(row[0], adsetIndices);
      if (parent !== null) {
        const list = autoByParent.get(parent) ?? [];
        list.push(row);
        autoByParent.set(parent, list);
      } else {
        orphansAuto.push(row);
      }
    }
    return { adsByParent: byParent, orphanAds: orphans, adsAutoByParent: autoByParent, orphanAdsAuto: orphansAuto };
  }, [buckets]);

  function renderRow([path, spec]: Row): ReactNode {
    const locked = isLocked(spec);
    const isChanged = changed.has(path);
    const derived = derivedCampaignBudget(path);
    const displayValue =
      !hasDisplayableValue(spec) && derived !== null
        ? formatCurrency(derived)
        : formatValue(path, spec);
    const suggestedDiff = isChanged
      ? formatRawValue(path, spec.agent_suggested_value)
      : null;
    // Group 1 = full prefix (meta key, distinguishes shared ad indices across
    // adsets); group 2 = local ad index (kept stable for testid).
    const creativeRefMatch = path.match(CREATIVE_REF_RE);
    const meta = creativeRefMatch ? adCreativeMeta.get(creativeRefMatch[1]) : undefined;
    const showThumb = Boolean(creativeRefMatch && meta && meta.thumbUrl);
    return (
      <div key={path} className="flex items-baseline gap-3" title={path}>
        <dt className="w-32 shrink-0 text-muted-foreground">
          {humanizeFieldPath(path)}
        </dt>
        <dd className={cn(
          "flex-1 min-w-0 flex items-center gap-2",
          locked ? "text-muted-foreground" : "font-medium",
        )}>
          {showThumb && meta && creativeRefMatch ? (
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={meta.thumbUrl}
                alt={`Creative ${String(spec.agent_suggested_value ?? spec.current_value ?? path)}`}
                className="h-full w-full object-cover"
              />
              {meta.mediaType === "video" ? (
                <span
                  data-testid={`video-play-overlay-${creativeRefMatch[2]}`}
                  className="absolute inset-0 flex items-center justify-center bg-black/30 text-white"
                >
                  <PlayIcon className="h-3 w-3" />
                </span>
              ) : null}
            </span>
          ) : null}
          <span className="min-w-0 truncate">
            {isChanged && suggestedDiff ? (
              <span>
                <span className="text-muted-foreground line-through">{suggestedDiff}</span>
                <span className="mx-1 text-muted-foreground">→</span>
                <span className="font-medium">{displayValue}</span>
              </span>
            ) : (
              displayValue
            )}
          </span>
          {locked ? (
            <LockIcon
              data-testid="lock-icon"
              className="ml-1 inline-block h-3 w-3 align-baseline text-muted-foreground"
            />
          ) : null}
        </dd>
      </div>
    );
  }

  function renderAutoReveal(revealKey: string, autoRows: Row[]): ReactNode {
    if (autoRows.length === 0) return null;
    const open = Boolean(revealOpen[revealKey]);
    return (
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => toggleReveal(revealKey)}
          className="text-[10px] italic text-muted-foreground hover:text-foreground"
        >
          {open
            ? `Hide ${autoRows.length} auto-generated field${autoRows.length === 1 ? "" : "s"}`
            : `▸ ${autoRows.length} auto-generated field${autoRows.length === 1 ? "" : "s"} (reveal)`}
        </button>
        {open ? (
          <dl className="mt-1 space-y-0.5 rounded bg-muted/30 p-2 text-xs">
            {autoRows.map(([path, spec]) => (
              <div key={path} className="flex items-baseline gap-3" title={path}>
                <dt className="w-32 shrink-0 text-muted-foreground">
                  {humanizeFieldPath(path)}
                </dt>
                <dd className="flex-1 min-w-0 truncate text-muted-foreground">
                  {formatValue(path, spec)}
                  <LockIcon data-testid="lock-icon" className="ml-1 inline-block h-3 w-3 align-baseline" />
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    );
  }

  // Inline ads block under each adset card — the indent + left border mark
  // hierarchy without shouting at the eye.
  function renderAdsBlock(parentAdsetIdx: number): ReactNode {
    const childAds = adsByParent.get(parentAdsetIdx);
    const childAdsAuto = adsAutoByParent.get(parentAdsetIdx) ?? [];
    if ((!childAds || childAds.size === 0) && childAdsAuto.length === 0) return null;
    const adIndices = childAds ? Array.from(childAds.keys()).sort((a, b) => a - b) : [];
    const totalAds = adIndices.length;
    return (
      <div className="ml-1 mt-2 border-l-2 border-border/50 pl-3">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <span>Ads · {totalAds}</span>
          <div className="flex-1 border-t border-border/40" />
        </div>
        <div className="space-y-2">
          {adIndices.map((adIdx) => {
            const rows = childAds!.get(adIdx) ?? [];
            const adLabel = totalAds > 1 ? `#${adIdx + 1}` : null;
            return (
              <div key={`ad-${adIdx}`} className="space-y-1">
                {adLabel ? (
                  <div className="text-[11px] font-medium text-muted-foreground">{adLabel}</div>
                ) : null}
                <dl className="space-y-0.5 text-xs">
                  {rows.map(renderRow)}
                </dl>
              </div>
            );
          })}
        </div>
        {renderAutoReveal(`ads-parent-${parentAdsetIdx}`, childAdsAuto)}
      </div>
    );
  }

  function renderBucket(args: {
    sectionKey: string;
    label: string;
    bucket: GroupBucket;
    revealKey: string;
    showCount: boolean;
    childRenderer?: (idx: number) => ReactNode;
  }): ReactNode {
    const { sectionKey, label, bucket, revealKey, showCount, childRenderer } = args;
    const indices = Array.from(bucket.main.keys()).sort((a, b) => a - b);
    if (indices.length === 0 && bucket.auto.length === 0) return null;
    const headerLabel = showCount ? `${label} · ${indices.length}` : label;
    return (
      <section key={sectionKey}>
        <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          <span>{headerLabel}</span>
          <div className="flex-1 border-t border-border/60" />
        </div>
        <div className="space-y-3">
          {indices.map((idx) => {
            const rows = bucket.main.get(idx) ?? [];
            const itemLabel = indices.length > 1 ? `#${idx + 1}` : null;
            return (
              <div key={`${sectionKey}-${idx}`} className="space-y-1">
                {itemLabel ? (
                  <div className="text-[11px] font-medium text-muted-foreground">{itemLabel}</div>
                ) : null}
                <dl className="space-y-0.5 text-xs">
                  {rows.map(renderRow)}
                </dl>
                {childRenderer ? childRenderer(idx) : null}
              </div>
            );
          })}
          {renderAutoReveal(revealKey, bucket.auto)}
        </div>
      </section>
    );
  }

  const orphanBucket: GroupBucket = { main: orphanAds, auto: orphanAdsAuto };

  return (
    <div className="space-y-4">
      {renderBucket({
        sectionKey: "campaigns",
        label: GROUP_LABELS.campaigns,
        bucket: buckets.campaigns,
        revealKey: "group-campaigns",
        showCount: false,
      })}
      {renderBucket({
        sectionKey: "adsets",
        label: GROUP_LABELS.adsets,
        bucket: buckets.adsets,
        revealKey: "group-adsets",
        showCount: true,
        childRenderer: renderAdsBlock,
      })}
      {renderBucket({
        sectionKey: "ads-orphan",
        label: GROUP_LABELS.ads,
        bucket: orphanBucket,
        revealKey: "ads-orphan",
        showCount: true,
      })}
      {renderBucket({
        sectionKey: "other",
        label: GROUP_LABELS.other,
        bucket: buckets.other,
        revealKey: "group-other",
        showCount: true,
      })}
    </div>
  );
}
