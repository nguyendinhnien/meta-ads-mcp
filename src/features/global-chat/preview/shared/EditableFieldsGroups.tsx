"use client";

import { useMemo, useState, type ReactNode } from "react";
import { LockIcon, PlayIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";
import { entityIndex, entityOfPath, formatCurrency, humanizeFieldPath, isCurrencyPath } from "./field-labels";

type GroupKey = "campaigns" | "adsets" | "ads" | "other";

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

function formatRawValue(path: FieldPath, value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Active" : "Paused";
  if (typeof value === "number") {
    return isCurrencyPath(path) ? formatCurrency(value) : value.toLocaleString();
  }
  // String numbers (e.g. BE sometimes sends "5000") for currency paths:
  if (isCurrencyPath(path) && typeof value === "string") {
    const n = Number(value);
    if (Number.isFinite(n)) return formatCurrency(n);
  }
  return String(value);
}

function formatValue(path: FieldPath, spec: EditableFieldSpec): string {
  const value =
    spec.locked_display_current ??
    spec.current_value ??
    spec.agent_suggested_value;
  return formatRawValue(path, value);
}

function isLocked(spec: EditableFieldSpec): boolean {
  return spec.edit_widget === "locked_display" || Boolean(spec.lock_reason);
}

// Empty non-locked rows are pure noise — BE emits the field in the schema
// but the actual value lives at a different tier (e.g. campaign has no
// daily_budget because budget is set per-adset). Hide so the receipt
// only shows fields that carry information. Locked rows still render
// with `—` + lock icon because "locked and empty" is still useful signal.
function hasDisplayableValue(spec: EditableFieldSpec): boolean {
  const resolved =
    spec.locked_display_current ??
    spec.current_value ??
    spec.agent_suggested_value;
  return resolved !== null && resolved !== undefined;
}

type AdCreativeMeta = { thumbUrl: string; mediaType: "image" | "video" };

// BE pairs creative_thumb_url + creative_media_type with each ads[N].creative_ref
// as locked_display fields. Fold them out of the normal row iteration and expose
// a per-ad-path lookup so the creative_ref row can render an inline thumb
// without showing the thumb/media-type fields as separate labeled rows.
//
// Keying must use the FULL path up to and including `ads[N]` (not just the
// numeric index): nested artifacts can have `adsets[0].ads[0]` and
// `adsets[1].ads[0]` simultaneously, both sharing index 0 but pointing at
// different creatives. Keying by index alone would collide and lose all but
// the last meta entry.
function pairAdCreativeMeta(
  entries: [FieldPath, EditableFieldSpec][],
): { filtered: [FieldPath, EditableFieldSpec][]; metaByPrefix: Map<string, AdCreativeMeta> } {
  // Capture path prefix up to and including the deepest `ads[N]`. Works for
  // flat `ads[0].creative_thumb_url` (prefix `ads[0]`) and nested forms.
  const thumbRe = /^((?:.+\.)?ads\[\d+\])\.creative_thumb_url$/;
  const typeRe = /^((?:.+\.)?ads\[\d+\])\.creative_media_type$/;
  const metaByPrefix = new Map<string, AdCreativeMeta>();
  const filtered: [FieldPath, EditableFieldSpec][] = [];

  // BE may carry the URL on locked_display_current, current_value, or
  // agent_suggested_value depending on artifact shape — try all three.
  const pickString = (spec: EditableFieldSpec): string => {
    const raw =
      spec.locked_display_current ??
      spec.current_value ??
      spec.agent_suggested_value;
    return typeof raw === "string" ? raw : "";
  };

  for (const [path, spec] of entries) {
    const tm = path.match(thumbRe);
    if (tm) {
      const key = tm[1];
      const current = metaByPrefix.get(key) ?? { thumbUrl: "", mediaType: "image" as const };
      metaByPrefix.set(key, { ...current, thumbUrl: pickString(spec) });
      continue;
    }
    const mm = path.match(typeRe);
    if (mm) {
      const key = mm[1];
      const current = metaByPrefix.get(key) ?? { thumbUrl: "", mediaType: "image" as const };
      const raw = pickString(spec);
      const mediaType: "image" | "video" = raw === "video" ? "video" : "image";
      metaByPrefix.set(key, { ...current, mediaType });
      continue;
    }
    filtered.push([path, spec]);
  }
  return { filtered, metaByPrefix };
}

// Map an ad path to its parent adset index.
//
// 1. Nested under an adset (`…adsets[N].ads[M]…`) → parent is N.
// 2. Campaign-scoped or fully flat (`campaigns[X].ads[M]…` or `ads[M]…`) —
//    no adset reference in the path. Fall back to a 1:1 index match against
//    the known adsets, or to the sole adset when only one exists. BE emits
//    this shape for "N adset × 1 ad each" requests where each `ads[M]` is
//    expected to land under `adsets[M]`.
// Returns null when no plausible parent exists — those ads render in a
// fallback "Ads (unassigned)" section so they aren't silently dropped.
function parentAdsetOfAd(path: string, knownAdsetIndices: Set<number>): number | null {
  const nested = path.match(/adsets\[(\d+)\]\.ads\[\d+\]/);
  if (nested) {
    const n = Number(nested[1]);
    return knownAdsetIndices.has(n) ? n : null;
  }
  // Match `ads[N]` whether at the start of the path or after any `.`-prefixed
  // segment (e.g. `campaigns[0].ads[0]`). The earlier nested check already
  // consumed `adsets[N].ads[M]` shapes, so we only see ads-without-adset here.
  const flat = path.match(/(?:^|\.)ads\[(\d+)\]/);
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
  // String-keyed reveal state covers both group-level reveals
  // (`group-campaigns`, `group-adsets`, `group-other`) and per-adset ad
  // reveals (`ads-parent-${idx}`) plus orphan ads (`ads-orphan`).
  const [revealOpen, setRevealOpen] = useState<Record<string, boolean>>({});
  const toggleReveal = (key: string) =>
    setRevealOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const rawEntries = useMemo(
    () => Object.entries(fields) as [FieldPath, EditableFieldSpec][],
    [fields],
  );
  const { entries, adCreativeMeta } = useMemo(() => {
    const { filtered, metaByPrefix } = pairAdCreativeMeta(rawEntries);
    return { entries: filtered, adCreativeMeta: metaByPrefix };
  }, [rawEntries]);
  const changed = useMemo(() => new Set(changedPaths ?? []), [changedPaths]);

  // Campaign-level daily_budget is usually empty because the budget is set
  // per-adset. Precompute the per-campaign sum so the Campaign row can
  // show a derived total ($X) instead of "—". Flat-shape adsets
  // (`adsets[M].daily_budget`) roll into campaign index 0 since BE emits
  // one campaign at a time in that envelope.
  const campaignBudgetSums = useMemo(() => {
    const sums = new Map<number, number>();
    for (const [path, spec] of entries) {
      const m = path.match(/^(?:campaigns\[(\d+)\]\.)?adsets\[\d+\]\.daily_budget$/);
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
    const m = path.match(/^campaigns\[(\d+)\]\.daily_budget$/);
    if (!m) return null;
    return campaignBudgetSums.get(Number(m[1])) ?? null;
  }

  const buckets = useMemo(() => {
    const acc: Record<GroupKey, {
      main: Map<number, [FieldPath, EditableFieldSpec][]>;
      auto: [FieldPath, EditableFieldSpec][];
    }> = {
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
      // Drop empty rows from the receipt unless the field is locked or we
      // can derive a value (e.g. campaign daily_budget rolled up from adsets).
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

  // Partition the ads bucket by their parent adset. Ads whose path nests
  // under a known adset (or whose flat index 1:1-matches an adset, or
  // when only one adset exists) are folded under that adset's card so the
  // hierarchy reads naturally. Ads we can't map fall through to an
  // "Ads (unassigned)" section so the data isn't silently dropped.
  const { adsByParent, orphanAds, adsAutoByParent, orphanAdsAuto } = useMemo(() => {
    const adsetIndices = new Set(buckets.adsets.main.keys());
    const byParent = new Map<number, Map<number, [FieldPath, EditableFieldSpec][]>>();
    const orphans = new Map<number, [FieldPath, EditableFieldSpec][]>();
    const autoByParent = new Map<number, [FieldPath, EditableFieldSpec][]>();
    const orphansAuto: [FieldPath, EditableFieldSpec][] = [];

    // BE may emit nested paths like `adsets[0].ads[0]`, `adsets[1].ads[0]`,
    // `adsets[2].ads[0]` — entityIndex returns the deepest segment, so all
    // three rows collapse into bucket key 0 even though they belong to
    // different parent adsets. Re-partition each row by its own path
    // instead of trusting a sample, so ads land under the correct parent.
    for (const [adIdx, rows] of buckets.ads.main) {
      for (const row of rows) {
        const parent = parentAdsetOfAd(row[0], adsetIndices);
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
      }
    }
    for (const [path, spec] of buckets.ads.auto) {
      const parent = parentAdsetOfAd(path, adsetIndices);
      if (parent !== null) {
        const list = autoByParent.get(parent) ?? [];
        list.push([path, spec]);
        autoByParent.set(parent, list);
      } else {
        orphansAuto.push([path, spec]);
      }
    }
    return { adsByParent: byParent, orphanAds: orphans, adsAutoByParent: autoByParent, orphanAdsAuto: orphansAuto };
  }, [buckets]);

  function renderRow([path, spec]: [FieldPath, EditableFieldSpec]): ReactNode {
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
    // Match against the full ad path prefix so nested artifacts with shared
    // ad indices (`adsets[0].ads[0]` vs `adsets[1].ads[0]`) get distinct
    // meta lookups. Group 1 = prefix used as meta key; group 2 = local ad
    // index preserved for stable testid emission.
    const creativeRefMatch = path.match(/^((?:.+\.)?ads\[(\d+)\])\.creative_ref$/);
    const meta = creativeRefMatch ? adCreativeMeta.get(creativeRefMatch[1]) : undefined;
    const showThumb = Boolean(creativeRefMatch && meta && meta.thumbUrl);
    return (
      <div
        key={path}
        className="flex items-baseline gap-3"
        title={path}
      >
        <dt className="w-32 shrink-0 text-muted-foreground">
          {humanizeFieldPath(path)}
        </dt>
        <dd className={cn(
          "flex-1 min-w-0 flex items-center gap-2",
          locked ? "text-muted-foreground" : "font-medium",
        )}>
          {showThumb && meta ? (
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={meta.thumbUrl}
                alt={`Creative ${String(spec.agent_suggested_value ?? spec.current_value ?? path)}`}
                className="h-full w-full object-cover"
              />
              {meta.mediaType === "video" ? (
                <span
                  data-testid={`video-play-overlay-${creativeRefMatch![2]}`}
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

  function renderAutoReveal(
    revealKey: string,
    autoRows: [FieldPath, EditableFieldSpec][],
  ): ReactNode {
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

  // Inline ads block rendered under each adset card so the parent → child
  // relationship is visually obvious. Indented with a left border to mark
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

  // Render order: Campaign → Adsets (ads nested inline) → Ads (orphan
  // fallback) → Other. The standalone Ads section only renders when there
  // are ads we couldn't map to an adset — typically when the artifact
  // contains ads but no adset rows at all.
  function renderGroup(g: GroupKey): ReactNode {
    const bucket = buckets[g];
    const indices = Array.from(bucket.main.keys()).sort((a, b) => a - b);
    const mainCount = Array.from(bucket.main.values()).reduce((sum, v) => sum + v.length, 0);
    const total = mainCount + bucket.auto.length;
    if (total === 0) return null;
    const countLabel = g === "campaigns"
      ? GROUP_LABELS[g]
      : `${GROUP_LABELS[g]} · ${indices.length}`;
    return (
      <section key={g}>
        <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          <span>{countLabel}</span>
          <div className="flex-1 border-t border-border/60" />
        </div>
        <div className="space-y-3">
          {indices.map((idx) => {
            const rows = bucket.main.get(idx) ?? [];
            const label = indices.length > 1 ? `#${idx + 1}` : null;
            return (
              <div key={`${g}-${idx}`} className="space-y-1">
                {label ? (
                  <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
                ) : null}
                <dl className="space-y-0.5 text-xs">
                  {rows.map(renderRow)}
                </dl>
                {g === "adsets" ? renderAdsBlock(idx) : null}
              </div>
            );
          })}
          {renderAutoReveal(`group-${g}`, bucket.auto)}
        </div>
      </section>
    );
  }

  const orphanIndices = Array.from(orphanAds.keys()).sort((a, b) => a - b);
  const orphanMainCount = Array.from(orphanAds.values()).reduce((sum, v) => sum + v.length, 0);
  const hasOrphan = orphanMainCount + orphanAdsAuto.length > 0;

  return (
    <div className="space-y-4">
      {renderGroup("campaigns")}
      {renderGroup("adsets")}
      {hasOrphan ? (
        <section>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span>Ads · {orphanIndices.length}</span>
            <div className="flex-1 border-t border-border/60" />
          </div>
          <div className="space-y-3">
            {orphanIndices.map((adIdx) => {
              const rows = orphanAds.get(adIdx) ?? [];
              const label = orphanIndices.length > 1 ? `#${adIdx + 1}` : null;
              return (
                <div key={`orphan-${adIdx}`} className="space-y-1">
                  {label ? (
                    <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
                  ) : null}
                  <dl className="space-y-0.5 text-xs">
                    {rows.map(renderRow)}
                  </dl>
                </div>
              );
            })}
            {renderAutoReveal("ads-orphan", orphanAdsAuto)}
          </div>
        </section>
      ) : null}
      {renderGroup("other")}
    </div>
  );
}
