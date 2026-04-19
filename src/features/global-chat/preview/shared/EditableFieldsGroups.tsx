"use client";

import { useMemo, useState } from "react";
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
// a per-ad-index lookup so the creative_ref row can render an inline thumb
// without showing the thumb/media-type fields as separate labeled rows.
function pairAdCreativeMeta(
  entries: [FieldPath, EditableFieldSpec][],
): { filtered: [FieldPath, EditableFieldSpec][]; metaByAdIdx: Map<number, AdCreativeMeta> } {
  // BE emits both flat (`ads[0].creative_thumb_url`) and nested
  // (`campaigns[0].adsets[0].ads[0].creative_thumb_url`) paths — match the
  // deepest `ads[N]` segment so nested artifacts still land in the meta map.
  const thumbRe = /ads\[(\d+)\]\.creative_thumb_url$/;
  const typeRe = /ads\[(\d+)\]\.creative_media_type$/;
  const metaByAdIdx = new Map<number, AdCreativeMeta>();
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
      const idx = Number(tm[1]);
      const current = metaByAdIdx.get(idx) ?? { thumbUrl: "", mediaType: "image" as const };
      metaByAdIdx.set(idx, { ...current, thumbUrl: pickString(spec) });
      continue;
    }
    const mm = path.match(typeRe);
    if (mm) {
      const idx = Number(mm[1]);
      const current = metaByAdIdx.get(idx) ?? { thumbUrl: "", mediaType: "image" as const };
      const raw = pickString(spec);
      const mediaType: "image" | "video" = raw === "video" ? "video" : "image";
      metaByAdIdx.set(idx, { ...current, mediaType });
      continue;
    }
    filtered.push([path, spec]);
  }
  return { filtered, metaByAdIdx };
}

export function EditableFieldsGroups({ fields, changedPaths }: Props) {
  const [revealAuto, setRevealAuto] = useState<Record<GroupKey, boolean>>({
    campaigns: false, adsets: false, ads: false, other: false,
  });

  const rawEntries = useMemo(
    () => Object.entries(fields) as [FieldPath, EditableFieldSpec][],
    [fields],
  );
  const { entries, adCreativeMeta } = useMemo(() => {
    const { filtered, metaByAdIdx } = pairAdCreativeMeta(rawEntries);
    return { entries: filtered, adCreativeMeta: metaByAdIdx };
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

  const groupKeys: GroupKey[] = ["campaigns", "adsets", "ads", "other"];

  return (
    <div className="space-y-4">
      {groupKeys.map((g) => {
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
                      {rows.map(([path, spec]) => {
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
                        const creativeRefMatch = path.match(/ads\[(\d+)\]\.creative_ref$/);
                        const meta = creativeRefMatch ? adCreativeMeta.get(Number(creativeRefMatch[1])) : undefined;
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
                                      data-testid={`video-play-overlay-${creativeRefMatch![1]}`}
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
                      })}
                    </dl>
                  </div>
                );
              })}

              {bucket.auto.length > 0 ? (
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setRevealAuto((prev) => ({ ...prev, [g]: !prev[g] }))}
                    className="text-[10px] italic text-muted-foreground hover:text-foreground"
                  >
                    {revealAuto[g]
                      ? `Hide ${bucket.auto.length} auto-generated field${bucket.auto.length === 1 ? "" : "s"}`
                      : `▸ ${bucket.auto.length} auto-generated field${bucket.auto.length === 1 ? "" : "s"} (reveal)`}
                  </button>
                  {revealAuto[g] ? (
                    <dl className="mt-1 space-y-0.5 rounded bg-muted/30 p-2 text-xs">
                      {bucket.auto.map(([path, spec]) => (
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
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
