"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn, validSavedAudiences } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { summaryLabel, type ChoiceOption } from "./clarification-value";

function DisabledReason({ reason }: { reason: string }) {
  return <span className="text-xs italic text-red-500">{reason}</span>;
}

const CHIPS_THRESHOLD = 6;

const HARDCODED_PLATFORMS: ChoiceOption[] = [
  { id: "ios", label: "iOS" },
  { id: "android", label: "Android" },
  { id: "both", label: "Cả hai" },
];

type ChoiceSource = ClarificationRequest | ClarificationSubQuestion;

interface BodyProps {
  request: ChoiceSource;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}

type KeysLookup = {
  audiences?: Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
  countries?: Array<{ code: string; name: string }>;
  apps?: Array<{
    appCode: string;
    name: string;
    platform?: string;
    applicationId?: string;
    haveEvent?: number;
  }>;
  workspace?: {
    manageAudienceIds?: string[];
    manageCountries?: string[];
    manageApps?: string[];
  };
};

function useResolvedOptions(request: ChoiceSource): ChoiceOption[] {
  const { keys } = useKeys();
  const lookup = keys as unknown as KeysLookup;
  return useMemo(() => {
    const src = request.options_source;
    if (src === "platforms") return HARDCODED_PLATFORMS;
    if (src === "audiences") {
      const all = lookup.audiences ?? [];
      const manage = lookup.workspace?.manageAudienceIds;
      const manageFiltered = Array.isArray(manage)
        ? all.filter((a) => manage.includes(a.id))
        : all;
      // Drop inactive + country-mismatched audiences from the list entirely
      // rather than rendering them disabled-with-red-text — cleaner UX,
      // matches what the composer form now does with the same function.
      const countryCodes = request.context?.filter_by?.country_codes;
      const dataConfig = Array.isArray(countryCodes) && countryCodes.length > 0
        ? { countries: countryCodes.map((c) => ({ code: c })) }
        : null;
      return manageFiltered
        .filter((a) => {
          // active:undefined means "field not sent by BE" — keep (pre-flag
          // data is common). Only active:false removes the audience.
          if (a.active === false) return false;
          if (!dataConfig) return true;
          // validSavedAudiences strict-rejects active:undefined; force true
          // so the helper only decides via targeting vs selected countries.
          return validSavedAudiences({ ...a, active: true }, dataConfig).valid;
        })
        .map((a) => ({ id: a.id, label: a.name }));
    }
    if (src === "countries") {
      const all = lookup.countries ?? [];
      const manage = lookup.workspace?.manageCountries;
      const filtered = Array.isArray(manage)
        ? all.filter((c) => manage.includes(c.code))
        : all;
      return filtered.map((c) => ({ id: c.code, label: c.name }));
    }
    if (src === "apps") {
      const all = lookup.apps ?? [];
      const manage = lookup.workspace?.manageApps;
      const manageFiltered = Array.isArray(manage)
        ? all.filter((a) => manage.includes(a.appCode) || (a.applicationId ? manage.includes(a.applicationId) : false))
        : all;
      // Goal gating mirrors composer + legacy campaign-creator: apps with
      // haveEvent=0 cannot serve non-APP_INSTALLS goals. BE convention: the
      // `optimization_goal` key is OMITTED from filter_by when the goal
      // hasn't been confirmed yet, so `"optimization_goal" in filter_by` is
      // the right check (distinguishes "not gated" from "gated but empty").
      const fb = request.context?.filter_by;
      const goalGated = fb && typeof fb === "object" && "optimization_goal" in fb;
      const goal = goalGated ? fb!.optimization_goal : undefined;
      const needsEvents = goalGated && typeof goal === "string" && goal.length > 0 && goal !== "APP_INSTALLS";
      return manageFiltered
        .filter((a) => (needsEvents ? a.haveEvent === 1 : true))
        .map((a) => ({
          id: a.appCode,
          label: a.platform ? `${a.name} (${a.platform})` : a.name,
        }));
    }
    return (request.options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
      description: o.description,
      ...(o.disabled ? { disabled: true, disabled_reason: o.disabled_reason } : {}),
    }));
  }, [
    request.options,
    request.options_source,
    request.context?.filter_by?.country_codes,
    request.context?.filter_by?.optimization_goal,
    request.context?.filter_by,
    lookup.audiences,
    lookup.countries,
    lookup.apps,
    lookup.workspace?.manageAudienceIds,
    lookup.workspace?.manageCountries,
    lookup.workspace?.manageApps,
  ]);
}

export function ChoiceWidgetBody({ request, onChange }: BodyProps) {
  const options = useResolvedOptions(request);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState("");

  // Body accepts BOTH ClarificationRequest (has request_id) AND
  // ClarificationSubQuestion (has question_id) — pick whichever identity
  // field is present so the reset effect fires on the right key.
  const requestIdKey =
    "request_id" in request ? request.request_id : request.question_id;
  const optionsRef = request.options;

  useEffect(() => {
    const defaultId = (optionsRef ?? []).find((o) => o.default)?.id;
    setPicked(defaultId ? new Set([defaultId]) : new Set());
    setCustom("");
  }, [requestIdKey, optionsRef]);

  const multi = Boolean(request.multiple);
  const useDropdown = !multi && options.length > CHIPS_THRESHOLD;
  const allowCustom = Boolean(request.allow_custom);

  const togglePick = (opt: ChoiceOption) => {
    if (opt.disabled) return;
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(opt.id)) next.delete(opt.id);
      else if (multi) next.add(opt.id);
      else return new Set([opt.id]);
      return next;
    });
  };

  const enabledPicked = useMemo(
    () => Array.from(picked).filter(
      (id) => !options.find((o) => o.id === id)?.disabled,
    ),
    [picked, options],
  );
  const ready = enabledPicked.length > 0 || (allowCustom && custom.trim().length > 0);

  // Emit current state upward on every change so the wrapper (or batch
  // container) knows whether Confirm should be enabled + what to submit.
  useEffect(() => {
    if (!ready) {
      onChange(null, "");
      return;
    }
    const value: ClarificationResponseValue = {
      kind: "choice",
      choice_ids: enabledPicked,
      ...(allowCustom && custom.trim() ? { custom: custom.trim() } : {}),
    };
    onChange(value, summaryLabel(value, options));
  }, [ready, enabledPicked, custom, allowCustom, onChange, options]);

  const hasDescriptions = options.some((o) => o.description);
  const useCardLayout = multi || hasDescriptions;

  return (
    <div className="space-y-3">
      {useDropdown ? (
        <Select
          value={Array.from(picked)[0] ?? ""}
          onValueChange={(v) => setPicked(new Set([v]))}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Chọn..." />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.id} value={opt.id} disabled={opt.disabled}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : useCardLayout && multi ? (
        <div className="flex flex-col gap-2 max-h-[260px] overflow-auto">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <label
                key={opt.id}
                className={cn(
                  "flex items-start gap-3 rounded-md border p-3 transition",
                  active ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40 hover:bg-muted/40",
                  disabled
                    ? "opacity-60 cursor-not-allowed hover:border-border/60 hover:bg-transparent"
                    : "cursor-pointer",
                )}
              >
                <Checkbox
                  checked={active}
                  onCheckedChange={() => togglePick(opt)}
                  aria-label={opt.label}
                  disabled={disabled}
                  className="mt-0.5"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span>{opt.label}</span>
                    {disabled && opt.disabled_reason ? (
                      <DisabledReason reason={opt.disabled_reason} />
                    ) : null}
                  </div>
                  {opt.description ? (
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                  ) : null}
                </div>
              </label>
            );
          })}
        </div>
      ) : useCardLayout ? (
        <div className="flex flex-col gap-2 max-h-[260px] overflow-auto">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                aria-disabled={disabled}
                onClick={() => togglePick(opt)}
                disabled={disabled}
                className={cn(
                  "flex items-start gap-3 rounded-md border p-3 text-left transition",
                  active ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40 hover:bg-muted/40",
                  disabled && "opacity-60 cursor-not-allowed hover:border-border/60 hover:bg-transparent",
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span>{opt.label}</span>
                    {disabled && opt.disabled_reason ? (
                      <DisabledReason reason={opt.disabled_reason} />
                    ) : null}
                  </div>
                  {opt.description ? (
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                  ) : null}
                </div>
                {active ? (
                  <CheckIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                aria-disabled={disabled}
                onClick={() => togglePick(opt)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border-2 px-3.5 py-1.5 text-sm transition",
                  active
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-border/60 bg-background hover:border-primary/40 hover:bg-muted/40",
                  disabled && "opacity-50 cursor-not-allowed pointer-events-none",
                )}
              >
                {active ? <CheckIcon className="h-3.5 w-3.5" /> : null}
                <span>{opt.label}</span>
                {disabled && opt.disabled_reason ? (
                  <DisabledReason reason={opt.disabled_reason} />
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {allowCustom ? (
        <Input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Khác: nhập nội dung..."
          className="h-9"
        />
      ) : null}
    </div>
  );
}
