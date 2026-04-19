"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
} from "../../../global-chat-contract";
import { summaryLabel, type ChoiceOption } from "./clarification-value";

// Red italic text appended to a disabled option's label.
function DisabledReason({ reason }: { reason: string }) {
  return (
    <span className="text-xs italic text-red-500">{reason}</span>
  );
}

const CHIPS_THRESHOLD = 6;

const HARDCODED_PLATFORMS: ChoiceOption[] = [
  { id: "ios", label: "iOS" },
  { id: "android", label: "Android" },
  { id: "both", label: "Cả hai" },
];

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

// Runtime shape of the fields ChoiceWidget reads from the keys provider.
// The provider's own type doesn't include audiences / manageAudienceIds yet.
type KeysLookup = {
  audiences?: Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
  countries?: Array<{ code: string; name: string }>;
  workspace?: {
    manageAudienceIds?: string[];
    manageCountries?: string[];
  };
};

function useResolvedOptions(request: ClarificationRequest): ChoiceOption[] {
  const { keys } = useKeys();
  const lookup = keys as unknown as KeysLookup;
  return useMemo(() => {
    const src = request.options_source;
    if (src === "platforms") return HARDCODED_PLATFORMS;
    if (src === "audiences") {
      const all = lookup.audiences ?? [];
      const manage = lookup.workspace?.manageAudienceIds;
      const filtered = Array.isArray(manage)
        ? all.filter((a) => manage.includes(a.id))
        : all;
      const countryCodes = request.context?.filter_by?.country_codes;
      const dataConfig = Array.isArray(countryCodes) && countryCodes.length > 0
        ? { countries: countryCodes.map((c) => ({ code: c })) }
        : null;
      return filtered.map((a) => {
        const check = dataConfig
          ? validSavedAudiences(a, dataConfig)
          : { valid: true, message: "" };
        return {
          id: a.id,
          label: a.name,
          ...(check.valid ? {} : { disabled: true, disabled_reason: check.message || "Invalid" }),
        };
      });
    }
    if (src === "countries") {
      const all = lookup.countries ?? [];
      const manage = lookup.workspace?.manageCountries;
      const filtered = Array.isArray(manage)
        ? all.filter((c) => manage.includes(c.code))
        : all;
      return filtered.map((c) => ({ id: c.code, label: c.name }));
    }
    // Explicit options from BE — honor disabled + disabled_reason when provided.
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
    lookup.audiences,
    lookup.countries,
    lookup.workspace?.manageAudienceIds,
    lookup.workspace?.manageCountries,
  ]);
}

export function ChoiceWidget({ request, onConfirm }: Props) {
  const options = useResolvedOptions(request);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState("");

  useEffect(() => {
    const defaultId = (request.options ?? []).find((o) => o.default)?.id;
    setPicked(defaultId ? new Set([defaultId]) : new Set());
    setCustom("");
  }, [request.request_id, request.options]);

  const multi = Boolean(request.multiple);
  const useDropdown = !multi && options.length > CHIPS_THRESHOLD;
  const allowCustom = Boolean(request.allow_custom);

  const togglePick = (opt: ChoiceOption) => {
    if (opt.disabled) return; // no-op for disabled options
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(opt.id)) next.delete(opt.id);
      else if (multi) next.add(opt.id);
      else return new Set([opt.id]);
      return next;
    });
  };

  // Ready when ≥1 ENABLED option picked, or (allow_custom and non-empty text).
  // togglePick already short-circuits disabled picks; the filter guards the
  // edge case where options become newly-disabled while selection lags behind.
  const enabledPicked = useMemo(
    () => Array.from(picked).filter(
      (id) => !options.find((o) => o.id === id)?.disabled,
    ),
    [picked, options],
  );
  const ready = enabledPicked.length > 0 || (allowCustom && custom.trim().length > 0);

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = {
      kind: "choice",
      choice_ids: enabledPicked,
      ...(allowCustom && custom.trim() ? { custom: custom.trim() } : {}),
    };
    onConfirm(summaryLabel(value, options), value);
  };

  // When any option carries a description, switch from horizontal chips to
  // vertical cards so the description reads cleanly under each label. Multi-
  // select always uses cards (checkbox row pattern).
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
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border/60 hover:border-primary/40 hover:bg-muted/40",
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
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border/60 hover:border-primary/40 hover:bg-muted/40",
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

      <div className="flex justify-end">
        <Button disabled={!ready} onClick={handleConfirm} className="min-w-[120px]">
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
