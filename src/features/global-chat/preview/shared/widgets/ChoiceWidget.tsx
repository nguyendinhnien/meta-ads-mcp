"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

function useResolvedOptions(request: ClarificationRequest): ChoiceOption[] {
  const { keys } = useKeys();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const keysAny = keys as any;
  return useMemo(() => {
    const src = request.options_source;
    if (src === "platforms") return HARDCODED_PLATFORMS;
    if (src === "audiences") {
      const all = (keysAny.audiences ?? []) as Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
      const manage = keysAny.workspace?.manageAudienceIds as string[] | undefined;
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
      const all = (keysAny.countries ?? []) as Array<{ code: string; name: string }>;
      const manage = keysAny.workspace?.manageCountries as string[] | undefined;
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    request.options,
    request.options_source,
    request.context?.filter_by?.country_codes,
    keysAny.audiences,
    keysAny.countries,
    keysAny.workspace?.manageAudienceIds,
    keysAny.workspace?.manageCountries,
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
  // Disabled picks can't land here (togglePick short-circuits), but we still
  // filter defensively in case state lags behind props.
  const enabledPicked = Array.from(picked).filter(
    (id) => !options.find((o) => o.id === id)?.disabled,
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
      ) : multi ? (
        <div className="flex flex-col gap-2 max-h-[220px] overflow-auto">
          {options.map((opt) => {
            const active = picked.has(opt.id);
            const disabled = Boolean(opt.disabled);
            return (
              <label
                key={opt.id}
                className={cn(
                  "flex items-start gap-2 text-sm",
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                )}
              >
                <Checkbox
                  checked={active}
                  onCheckedChange={() => togglePick(opt)}
                  aria-label={opt.label}
                  disabled={disabled}
                />
                <span>
                  {opt.label}
                  {disabled && opt.disabled_reason ? (
                    <span className="ml-2 text-xs italic text-red-500">
                      {opt.disabled_reason}
                    </span>
                  ) : null}
                  {opt.description ? (
                    <span className="block text-xs text-muted-foreground">{opt.description}</span>
                  ) : null}
                </span>
              </label>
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
                  "px-3 py-1 rounded-full text-sm border",
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted",
                  disabled && "opacity-50 cursor-not-allowed pointer-events-none",
                )}
              >
                {opt.label}
                {disabled && opt.disabled_reason ? (
                  <span className="ml-2 text-xs italic text-red-500">
                    ({opt.disabled_reason})
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {allowCustom ? (
        <input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Khác: nhập nội dung..."
          className="w-full h-8 rounded-md border px-2 text-sm"
        />
      ) : null}

      <div className="flex justify-end">
        <Button size="sm" disabled={!ready} onClick={handleConfirm}>
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
