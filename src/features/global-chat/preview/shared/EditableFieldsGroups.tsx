"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CopyIcon, ExternalLinkIcon, LockIcon, PlayIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";
import type { DuplicateAdsetRef } from "../duplicate-adset-intent";
import { buildLegacyUrl } from "../list/legacy-urls";
import { AdSummaryRow } from "./AdSummaryRow";
import { AssetPreviewModal } from "./AssetPreviewModal";
import { EditableAutoNameRow } from "./EditableAutoNameRow";
import { entityIndex, entityOfPath, formatCurrency, humanizeFieldPath, isCurrencyPath } from "./field-labels";
import { NameWithId } from "./NameWithId";
import { PREVIEW_TOKENS, STATUS_TOKENS, type StatusKind, statusBgClass } from "./preview-tokens";
import { useAssetDetail } from "./use-asset-detail";

const EMPTY_DASH = "—";

function StatusDot({ kind }: { kind: StatusKind }) {
  return (
    <span
      className={cn("inline-block h-1.5 w-1.5 rounded-full", statusBgClass(kind))}
      aria-hidden
    />
  );
}

type GroupKey = "campaigns" | "adsets" | "ads" | "other";
type Row = [FieldPath, EditableFieldSpec];
type GroupBucket = { main: Map<number, Row[]>; auto: Row[] };

export type UniformField = {
  // Relative suffix (eg "status", "daily_budget") — stable identifier across
  // adset indices. Use to drop the field from per-adset render.
  suffix: string;
  // Human-readable label for the chip ("Status", "Daily budget").
  label: string;
  // Pre-formatted display value, identical across all adsets (that's the
  // hoisting condition).
  display: string;
  // One sample row from any adset — use its spec for icon/lock decisions.
  sampleRow: Row;
};

// Suffixes never hoisted, even when uniform: audience is THE differentiator
// in vary_audience mode and adset names auto-generate to differ.
const NEVER_HOIST = new Set(["saved_audience_id", "name"]);

const ADSET_PATH_RE = /adsets\[\d+\]\.(.+)$/;

// Find adset fields whose display value is identical across every adset and
// promote them into a "all share" header strip. Returns [] for single-adset
// previews — there's nothing to deduplicate.
export function extractCommonAdsetFields(adsetBucket: GroupBucket): UniformField[] {
  const indices = Array.from(adsetBucket.main.keys());
  if (indices.length < 2) return [];

  const bySuffix = new Map<string, Row[]>();
  for (const idx of indices) {
    const rows = adsetBucket.main.get(idx) ?? [];
    for (const row of rows) {
      const m = row[0].match(ADSET_PATH_RE);
      if (!m) continue;
      const suffix = m[1];
      if (NEVER_HOIST.has(suffix)) continue;
      if (!bySuffix.has(suffix)) bySuffix.set(suffix, []);
      bySuffix.get(suffix)!.push(row);
    }
  }

  const out: UniformField[] = [];
  for (const [suffix, entries] of bySuffix) {
    if (entries.length !== indices.length) continue;
    const first = formatValue(entries[0][0], entries[0][1]);
    const allSame = entries.every(([p, s]) => formatValue(p, s) === first);
    if (!allSame) continue;
    if (first === EMPTY_DASH) continue;
    out.push({
      suffix,
      label: humanizeFieldPath(entries[0][0]),
      display: first,
      sampleRow: entries[0],
    });
  }
  return out;
}

interface Props {
  fields: Record<FieldPath, EditableFieldSpec>;
  fieldErrors: Record<FieldPath, string | undefined>;
  changedPaths?: string[];
  // Workspace audience catalog. When supplied, `saved_audience_id` rows
  // resolve the id into the user-facing audience name; the raw id stays
  // visible in mono so round-trip parsing still works.
  audiences?: Array<{ id: string; name: string }>;
  // Disabled by default until BE has a publish-time override contract.
  // When explicitly enabled, auto-generated campaign names can show a local
  // override affordance owned by the parent via fieldOverrides/onFieldOverride.
  allowAutoNameOverride?: boolean;
  fieldOverrides?: Record<FieldPath, string>;
  onFieldOverride?: (path: FieldPath, next: string | null) => void;
  adsetDuplicateRefs?: DuplicateAdsetRef[];
  onDuplicateAdset?: (ref: DuplicateAdsetRef) => void;
  // Optional campaign context for header replacement ("CAMPAIGN" →
  // campaign_id + manage deeplink).
  campaignId?: string;
  campaignCode?: string;
  workspaceCode?: string;
  adAccountId?: string;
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
const CAMPAIGN_ID_PATH_RE = /^campaigns\[\d+\]\.(campaign_id|campaign_platform_id|id)$/;
const CAMPAIGN_CODE_PATH_RE = /^campaigns\[\d+\]\.(campaign_code|code)$/;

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

const SAVED_AUDIENCE_ID_RE = /\.saved_audience_id$/;

const CAMPAIGN_NAME_RE = /^campaigns\[\d+\]\.name$/;

export function EditableFieldsGroups({
  fields,
  changedPaths,
  audiences,
  allowAutoNameOverride = false,
  fieldOverrides,
  onFieldOverride,
  adsetDuplicateRefs,
  onDuplicateAdset,
  campaignId,
  campaignCode,
  workspaceCode,
  adAccountId,
}: Props) {
  const [internalOverrides, setInternalOverrides] = useState<Record<FieldPath, string>>({});
  const overrides = fieldOverrides ?? internalOverrides;
  const commitOverride = (path: FieldPath, next: string | null) => {
    if (onFieldOverride) {
      onFieldOverride(path, next);
      return;
    }
    setInternalOverrides((prev) => {
      const copy = { ...prev };
      if (next === null) delete copy[path];
      else copy[path] = next;
      return copy;
    });
  };
  const audienceById = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of audiences ?? []) map.set(a.id, a.name);
    return map;
  }, [audiences]);
  // Reveal-key namespaces: `group-${GroupKey}`, `ads-parent-${idx}`, `ads-orphan`.
  const [revealOpen, setRevealOpen] = useState<Record<string, boolean>>({});
  const [previewAssetCode, setPreviewAssetCode] = useState<string | null>(null);
  const toggleReveal = (key: string) =>
    setRevealOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const { entries, adCreativeMeta } = useMemo(
    () => pairAdCreativeMeta(Object.entries(fields) as Row[]),
    [fields],
  );
  const campaignIdFromFields = useMemo(() => {
    for (const [path, spec] of Object.entries(fields) as Row[]) {
      if (!CAMPAIGN_ID_PATH_RE.test(path)) continue;
      const value = resolveValue(spec);
      if (typeof value === "string" && value.length > 0) return value;
    }
    return undefined;
  }, [fields]);
  const campaignCodeFromFields = useMemo(() => {
    for (const [path, spec] of Object.entries(fields) as Row[]) {
      if (!CAMPAIGN_CODE_PATH_RE.test(path)) continue;
      const value = resolveValue(spec);
      if (typeof value === "string" && value.length > 0) return value;
    }
    return undefined;
  }, [fields]);
  const resolvedCampaignId = campaignId ?? campaignIdFromFields;
  const resolvedCampaignCode = campaignCode ?? campaignCodeFromFields;
  const campaignManageUrl = useMemo(() => {
    if (!workspaceCode || !adAccountId || !resolvedCampaignCode) return null;
    return buildLegacyUrl("edit", {
      workspaceCode,
      adAccountId,
      campaignCode: resolvedCampaignCode,
    });
  }, [workspaceCode, adAccountId, resolvedCampaignCode]);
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
    const rawDisplay =
      !hasDisplayableValue(spec) && derived !== null
        ? formatCurrency(derived)
        : formatValue(path, spec);
    // Resolve saved_audience_id ids → names when the workspace catalog has
    // them. Raw id stays available below in mono so round-trip parsing
    // survives. We only swap the display when a name is actually known.
    const isAudiencePath = SAVED_AUDIENCE_ID_RE.test(path);
    const audienceName = isAudiencePath ? audienceById.get(rawDisplay) : undefined;
    const displayValue = audienceName ?? rawDisplay;
    const audienceIdMono = isAudiencePath && audienceName ? rawDisplay : null;
    const suggestedDiff = isChanged
      ? formatRawValue(path, spec.agent_suggested_value)
      : null;
    // Group 1 = full prefix (meta key, distinguishes shared ad indices across
    // adsets); group 2 = local ad index (kept stable for testid).
    const creativeRefMatch = path.match(CREATIVE_REF_RE);
    const meta = creativeRefMatch ? adCreativeMeta.get(creativeRefMatch[1]) : undefined;
    const showThumb = Boolean(creativeRefMatch && meta && meta.thumbUrl);
    const statusKind = STATUS_TOKENS[displayValue];
    const isEmpty = displayValue === EMPTY_DASH;
    const isCurrency = isCurrencyPath(path);
    return (
      <div
        key={path}
        className="grid grid-cols-[6.5rem_1fr] items-baseline gap-2"
        title={path}
      >
        <dt className="truncate text-muted-foreground">
          {humanizeFieldPath(path)}
        </dt>
        <dd
          className={cn(
            "flex min-w-0 items-center gap-2",
            locked && !isEmpty && "text-muted-foreground",
            !locked && !isEmpty && "font-medium",
            isEmpty && "text-muted-foreground/50",
            isCurrency && "tabular-nums",
          )}
        >
          {showThumb && meta && creativeRefMatch ? (
            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md bg-muted ring-1 ring-border/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={meta.thumbUrl}
                alt={`Creative ${String(spec.agent_suggested_value ?? spec.current_value ?? path)}`}
                className="h-full w-full object-cover"
              />
              {meta.mediaType === "video" ? (
                <span
                  data-testid={`video-play-overlay-${creativeRefMatch[2]}`}
                  className="absolute inset-0 flex items-center justify-center bg-black/40 text-white"
                >
                  <PlayIcon className="h-3 w-3" />
                </span>
              ) : null}
            </span>
          ) : null}
          {statusKind ? <StatusDot kind={statusKind} /> : null}
          <span className="min-w-0 truncate">
            {isChanged && suggestedDiff ? (
              <span>
                <span className="text-muted-foreground line-through">{suggestedDiff}</span>
                <span className="mx-1 text-muted-foreground">→</span>
                <span className="font-medium">{displayValue}</span>
              </span>
            ) : audienceIdMono ? (
              <NameWithId name={displayValue} id={audienceIdMono} truncate />
            ) : (
              displayValue
            )}
          </span>
          {locked ? (
            <LockIcon
              data-testid="lock-icon"
              className="ml-1 inline-block h-3 w-3 align-baseline text-muted-foreground/70"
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
          <dl className="mt-1 space-y-1 rounded bg-muted/30 p-2 text-xs">
            {autoRows.map(([path, spec]) => {
              if (allowAutoNameOverride && CAMPAIGN_NAME_RE.test(path)) {
                return (
                  <EditableAutoNameRow
                    key={path}
                    path={path}
                    spec={spec}
                    display={formatValue(path, spec)}
                    override={overrides[path] ?? null}
                    onCommit={(next) => commitOverride(path, next)}
                  />
                );
              }
              return (
                <div key={path} className="flex items-baseline gap-3" title={path}>
                  <dt className="w-32 shrink-0 text-muted-foreground">
                    {humanizeFieldPath(path)}
                  </dt>
                  <dd className="flex-1 min-w-0 truncate text-muted-foreground">
                    {formatValue(path, spec)}
                    <LockIcon data-testid="lock-icon" className="ml-1 inline-block h-3 w-3 align-baseline" />
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : null}
      </div>
    );
  }

  // Inline ads block under each adset card. Each ad collapses into a single
  // clickable row (thumb · creative name · status · chevron). Click opens the
  // shared `AssetPreviewModal` lifted to the top-level component scope.
  function renderAdsBlock(parentAdsetIdx: number): ReactNode {
    const childAds = adsByParent.get(parentAdsetIdx);
    const childAdsAuto = adsAutoByParent.get(parentAdsetIdx) ?? [];
    if ((!childAds || childAds.size === 0) && childAdsAuto.length === 0) return null;
    const adIndices = childAds ? Array.from(childAds.keys()).sort((a, b) => a - b) : [];
    const totalAds = adIndices.length;
    return (
      <div className="mt-2 space-y-1 rounded border border-dashed border-border/60 bg-background/40 p-1.5">
        <div className="flex items-center gap-2 px-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          <span className={cn("inline-block h-1 w-1 rounded-full", PREVIEW_TOKENS.adAccent)} />
          <span>Ads · {totalAds}</span>
        </div>
        {adIndices.map((adIdx) => {
          const rows = childAds!.get(adIdx) ?? [];
          const adLabel = totalAds > 1 ? `#${adIdx + 1}` : null;
          // Walk the rows to find creative_ref (asset code source) + status
          // and the thumbnail meta entry already paired by pairAdCreativeMeta.
          let assetCode: string | null = null;
          let statusKind: "active" | "paused" | null = null;
          let thumbPrefix: string | null = null;
          for (const [path, spec] of rows) {
            const refMatch = path.match(CREATIVE_REF_RE);
            if (refMatch) {
              const v = resolveValue(spec);
              if (typeof v === "string" && v.length > 0) {
                assetCode = v;
                thumbPrefix = refMatch[1];
              }
              continue;
            }
            if (/\.status$/.test(path)) {
              const display = formatValue(path, spec);
              const tok = STATUS_TOKENS[display];
              if (tok) statusKind = tok;
            }
          }
          const meta = thumbPrefix ? adCreativeMeta.get(thumbPrefix) : undefined;
          const thumbUrl = meta?.thumbUrl ?? null;
          const mediaType = meta?.mediaType;
          return (
            <AdSummaryRow
              key={`ad-${adIdx}`}
              adLabel={adLabel}
              assetCode={assetCode}
              thumbUrl={thumbUrl}
              mediaType={mediaType}
              statusKind={statusKind}
              onOpen={(code) => setPreviewAssetCode(code)}
              testIdAnchor={String(adIdx)}
            />
          );
        })}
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
    // "card": wrap each item in a bordered card with a left accent stripe
    // and a chip-style #N label. Used for adsets + orphan ads where users
    // visually parse a list of siblings.
    // "strip": collapse rows into an inline · -separated chip cluster. Used
    // for the single-campaign group where 3 short tokens read better as a
    // header strip than as a stacked dl.
    // "plain" stays compact for miscellaneous "other" sections.
    itemStyle?: "plain" | "card" | "strip";
    accentClass?: string;
    // When provided, hoist these per-item fields into a header strip and
    // suppress them from individual item dl rows. Only meaningful for the
    // "card" style sections (adsets) where siblings often share values.
    hoistedFields?: UniformField[];
  }): ReactNode {
    const {
      sectionKey,
      label,
      bucket,
      revealKey,
      showCount,
      childRenderer,
      itemStyle = "plain",
      accentClass = PREVIEW_TOKENS.adsetAccent,
      hoistedFields = [],
    } = args;
    const indices = Array.from(bucket.main.keys()).sort((a, b) => a - b);
    if (indices.length === 0 && bucket.auto.length === 0) return null;
    const headerLabel = showCount ? `${label} · ${indices.length}` : label;
    const hoistedSuffixes = new Set(hoistedFields.map((f) => f.suffix));
    return (
      <section key={sectionKey}>
        <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {showCount && itemStyle === "card" ? (
            <span className={cn("inline-block h-1 w-1 rounded-full", accentClass)} />
          ) : null}
          <span>{headerLabel}</span>
          {hoistedFields.length > 0 ? (
            <span className="flex items-center gap-x-2 normal-case tracking-normal text-muted-foreground">
              <span className="text-muted-foreground/40">·</span>
              <span className="text-[10px] font-medium text-muted-foreground/70">shared:</span>
              {hoistedFields.map((field, i) => {
                const statusKind = STATUS_TOKENS[field.display];
                return (
                  <span key={field.suffix} className="flex items-center gap-1 text-[11px]">
                    {i > 0 ? <span className="text-muted-foreground/40">·</span> : null}
                    {statusKind ? <StatusDot kind={statusKind} /> : null}
                    <span className={cn(isCurrencyPath(field.sampleRow[0]) && "tabular-nums")}>
                      {field.display}
                    </span>
                  </span>
                );
              })}
            </span>
          ) : null}
          <div className="flex-1 border-t border-border/60" />
        </div>
        <div className={itemStyle === "card" ? "space-y-2" : "space-y-3"}>
          {indices.map((idx) => {
            const allRows = bucket.main.get(idx) ?? [];
            const rows = hoistedSuffixes.size === 0
              ? allRows
              : allRows.filter(([path]) => {
                  const m = path.match(ADSET_PATH_RE);
                  return !m || !hoistedSuffixes.has(m[1]);
                });
            const itemLabel = indices.length > 1 ? `#${idx + 1}` : null;
            if (itemStyle === "strip") {
              return (
                <div
                  key={`${sectionKey}-${idx}`}
                  className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded border border-border/60 bg-muted/40 px-2 py-1 text-[11px]"
                >
                  {rows.map(([path, spec], i) => {
                    const display = formatValue(path, spec);
                    if (display === EMPTY_DASH) return null;
                    const statusKind = STATUS_TOKENS[display];
                    const fieldLocked = isLocked(spec);
                    return (
                      <span key={path} className="flex items-center gap-1" title={path}>
                        {i > 0 ? <span className="text-border">·</span> : null}
                        {statusKind ? <StatusDot kind={statusKind} /> : null}
                        <span className={cn(isCurrencyPath(path) && "tabular-nums font-medium")}>
                          {display}
                        </span>
                        {fieldLocked ? (
                          <LockIcon
                            data-testid="lock-icon"
                            className="h-2.5 w-2.5 text-muted-foreground/60"
                          />
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              );
            }
            if (itemStyle === "card") {
              const duplicateRef = sectionKey === "adsets" ? adsetRefByIndex.get(idx) : undefined;
              const canDuplicate = Boolean(
                duplicateRef?.source_adset_id &&
                duplicateRef?.source_campaign_id &&
                onDuplicateAdset,
              );
              const duplicateLabel = canDuplicate
                ? `Duplicate adset #${idx + 1}`
                : `Missing source id for adset #${idx + 1}`;
              return (
                <div
                  key={`${sectionKey}-${idx}`}
                  className="relative overflow-hidden rounded-md border border-border/70 bg-card"
                >
                  <span
                    className={cn("absolute inset-y-0 left-0 w-0.5", accentClass)}
                    aria-hidden
                  />
                  <div className="space-y-1 px-2 py-1.5 pl-2.5">
                    {itemLabel || duplicateRef ? (
                      <div className="-mx-0.5 -mt-0.5 mb-0.5 flex items-center gap-2">
                        <span className="rounded-sm bg-muted px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/80">
                          {itemLabel ?? `#${idx + 1}`}
                        </span>
                        {sectionKey === "adsets" && onDuplicateAdset ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={!canDuplicate}
                            aria-label={duplicateLabel}
                            title={duplicateLabel}
                            onClick={() => {
                              if (duplicateRef && canDuplicate) onDuplicateAdset(duplicateRef);
                            }}
                            className="ml-auto h-6 gap-1 px-1.5 text-[10px]"
                          >
                            <CopyIcon className="h-3 w-3" />
                            Duplicate...
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                    {rows.length > 0 ? (
                      <dl className="space-y-0.5 text-xs">{rows.map(renderRow)}</dl>
                    ) : null}
                    {childRenderer ? childRenderer(idx) : null}
                  </div>
                </div>
              );
            }
            return (
              <div key={`${sectionKey}-${idx}`} className="space-y-0.5">
                {itemLabel ? (
                  <div className="text-[11px] font-medium text-muted-foreground">{itemLabel}</div>
                ) : null}
                <dl className="space-y-0.5 text-xs">{rows.map(renderRow)}</dl>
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
  const adsetCommonFields = useMemo(
    () => extractCommonAdsetFields(buckets.adsets),
    [buckets.adsets],
  );
  const adsetRefByIndex = useMemo(() => {
    const map = new Map<number, DuplicateAdsetRef>();
    for (const ref of adsetDuplicateRefs ?? []) map.set(ref.index, ref);
    return map;
  }, [adsetDuplicateRefs]);

  // Campaign section is hand-laid: name (auto-gen, editable) anchors the top
  // and the remaining 3-ish rows (Daily budget · Status · Objective) collapse
  // to a single inline strip. Skips renderBucket entirely so the order +
  // strip layout aren't fighting renderBucket's per-row dl pattern.
  function renderCampaignSection(): ReactNode {
    const bucket = buckets.campaigns;
    const indices = Array.from(bucket.main.keys()).sort((a, b) => a - b);
    const nameRow = bucket.auto.find(([path]) => CAMPAIGN_NAME_RE.test(path));
    const otherAutoRows = bucket.auto.filter(([path]) => !CAMPAIGN_NAME_RE.test(path));
    const stripRows: Row[] = [];
    for (const idx of indices) {
      for (const row of bucket.main.get(idx) ?? []) stripRows.push(row);
    }
    if (!nameRow && stripRows.length === 0 && otherAutoRows.length === 0) return null;
    return (
      <section>
        <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {resolvedCampaignId ? (
            <span className="max-w-[16rem] truncate font-mono normal-case tracking-normal text-foreground" title={resolvedCampaignId}>
              {resolvedCampaignId}
            </span>
          ) : (
            <span>Campaign</span>
          )}
          {campaignManageUrl ? (
            <a
              href={campaignManageUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open campaign in Campaign Manage"
              className="rounded p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <ExternalLinkIcon className="h-3 w-3" />
            </a>
          ) : null}
          <div className="flex-1 border-t border-border/60" />
        </div>
        <div className="space-y-1">
          {nameRow && allowAutoNameOverride ? (
            <EditableAutoNameRow
              path={nameRow[0]}
              spec={nameRow[1]}
              display={formatValue(nameRow[0], nameRow[1])}
              override={overrides[nameRow[0]] ?? null}
              onCommit={(next) => commitOverride(nameRow[0], next)}
            />
          ) : nameRow ? (
            <div className="space-y-0.5" title={nameRow[0]}>
              <span className="block min-w-0 break-all font-mono text-[11px] leading-snug text-muted-foreground">
                {formatValue(nameRow[0], nameRow[1])}
              </span>
            </div>
          ) : null}
          {stripRows.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded border border-border/60 bg-muted/40 px-2 py-1 text-[11px]">
              {stripRows.map((row, i) => {
                const [path, spec] = row;
                const derived = derivedCampaignBudget(path);
                const display =
                  !hasDisplayableValue(spec) && derived !== null
                    ? formatCurrency(derived)
                    : formatValue(path, spec);
                if (display === EMPTY_DASH) return null;
                const statusKind = STATUS_TOKENS[display];
                const fieldLocked = isLocked(spec);
                return (
                  <span key={path} className="flex items-center gap-1" title={path}>
                    {i > 0 ? <span className="text-border">·</span> : null}
                    {statusKind ? <StatusDot kind={statusKind} /> : null}
                    <span className={cn(isCurrencyPath(path) && "tabular-nums font-medium")}>
                      {display}
                    </span>
                    {fieldLocked ? (
                      <LockIcon
                        data-testid="lock-icon"
                        className="h-2.5 w-2.5 text-muted-foreground/60"
                      />
                    ) : null}
                  </span>
                );
              })}
            </div>
          ) : null}
          {renderAutoReveal("group-campaigns", otherAutoRows)}
        </div>
      </section>
    );
  }

  // Map asset_code → list of 1-based adset numbers that reference it. Drives
  // the "Used in adsets #1 #2 #3" footer in AssetPreviewModal.
  const assetCodeToAdsets = useMemo(() => {
    const map = new Map<string, number[]>();
    const addRef = (code: string, parentIdx: number) => {
      const display = parentIdx + 1;
      if (!map.has(code)) map.set(code, []);
      const list = map.get(code)!;
      if (!list.includes(display)) list.push(display);
    };
    for (const [parentIdx, slotMap] of adsByParent) {
      for (const rows of slotMap.values()) {
        for (const [path, spec] of rows) {
          if (!CREATIVE_REF_RE.test(path)) continue;
          const v = resolveValue(spec);
          if (typeof v === "string" && v.length > 0) addRef(v, parentIdx);
        }
      }
    }
    return map;
  }, [adsByParent]);

  return (
    <div className="space-y-4">
      {renderCampaignSection()}
      {renderBucket({
        sectionKey: "adsets",
        label: GROUP_LABELS.adsets,
        bucket: buckets.adsets,
        revealKey: "group-adsets",
        showCount: true,
        childRenderer: renderAdsBlock,
        itemStyle: "card",
        accentClass: PREVIEW_TOKENS.adsetAccent,
        hoistedFields: adsetCommonFields,
      })}
      {renderBucket({
        sectionKey: "ads-orphan",
        label: GROUP_LABELS.ads,
        bucket: orphanBucket,
        revealKey: "ads-orphan",
        showCount: true,
        itemStyle: "card",
        accentClass: PREVIEW_TOKENS.adAccent,
      })}
      {renderBucket({
        sectionKey: "other",
        label: GROUP_LABELS.other,
        bucket: buckets.other,
        revealKey: "group-other",
        showCount: true,
      })}
      <AssetPreviewModalShell
        previewAssetCode={previewAssetCode}
        onClose={() => setPreviewAssetCode(null)}
        usedInAdsets={previewAssetCode ? assetCodeToAdsets.get(previewAssetCode) ?? [] : []}
      />
    </div>
  );
}

// Hook lives inside its own component so `useAssetDetail` only fires while
// the modal has a code to load — opening + closing toggles fetch lifecycle
// cleanly without leaking into EditableFieldsGroups' main render.
function AssetPreviewModalShell({
  previewAssetCode,
  onClose,
  usedInAdsets,
}: {
  previewAssetCode: string | null;
  onClose: () => void;
  usedInAdsets: number[];
}) {
  const detail = useAssetDetail(previewAssetCode);
  return (
    <AssetPreviewModal
      asset={detail.asset}
      fallbackCode={previewAssetCode}
      loading={detail.loading}
      error={detail.error}
      usedInAdsets={usedInAdsets}
      open={previewAssetCode !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
