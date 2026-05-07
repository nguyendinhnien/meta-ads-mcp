"use client";

import { useEffect, useMemo } from "react";
import { Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { validSavedAudiences } from "@/lib/utils";
import type { ComposerAction, ComposerState } from "../composer-state";

interface Props {
  state: ComposerState;
  dispatch: (action: ComposerAction) => void;
  audiences: Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
  audiencesLoading?: boolean;
  adsetBudgetLimit?: number;
}

const MODE_LABELS: Record<ComposerState["axis_mode"], string> = {
  vary_audience: "Vary audience (1 budget · N audiences)",
  vary_budget: "Vary budget (M budgets · 1 audience)",
  matrix: "Matrix (M budgets × P audiences)",
};

export function StepAdsets({ state, dispatch, audiences, audiencesLoading, adsetBudgetLimit }: Props) {
  const visibleAudiences = useMemo(() => {
    const activeOnly = audiences.filter((a) => a.active !== false);
    if (state.markets.length === 0) return activeOnly;
    const dataConfig = { countries: state.markets.map((code) => ({ code })) };
    // Force active:true into the helper so it only decides via targeting
    // vs the selected countries (validSavedAudiences's own active check
    // rejects undefined).
    return activeOnly.filter((a) => validSavedAudiences({ ...a, active: true }, dataConfig).valid);
  }, [audiences, state.markets]);
  useEffect(() => {
    if (audiencesLoading || audiences.length === 0) return;
    state.saved_audience_ids.forEach((id, index) => {
      if (id && !visibleAudiences.some((audience) => audience.id === id)) {
        dispatch({ type: "set_audience_at", index, id: "" });
      }
    });
  }, [audiences.length, audiencesLoading, dispatch, state.saved_audience_ids, visibleAudiences]);

  const M = state.daily_budgets.length;
  const P = state.saved_audience_ids.length;
  const total = M * P;

  const showBudgetRepeater = state.axis_mode !== "vary_audience";
  const showAudienceRepeater = state.axis_mode !== "vary_budget";

  return (
    <div className="space-y-3 text-xs">
      <div>
        <Label htmlFor="composer-mode">Mode</Label>
        <select
          id="composer-mode"
          value={state.axis_mode}
          onChange={(e) =>
            dispatch({ type: "set_axis_mode", mode: e.target.value as ComposerState["axis_mode"] })
          }
          className="w-full h-8 rounded-md border px-2 text-sm"
        >
          {(Object.keys(MODE_LABELS) as ComposerState["axis_mode"][]).map((m) => (
            <option key={m} value={m}>{MODE_LABELS[m]}</option>
          ))}
        </select>
      </div>

      {showBudgetRepeater ? (
        <BudgetRepeater state={state} dispatch={dispatch} adsetBudgetLimit={adsetBudgetLimit} />
      ) : (
        <SingleBudget state={state} dispatch={dispatch} adsetBudgetLimit={adsetBudgetLimit} />
      )}

      {showAudienceRepeater ? (
        <AudienceRepeater
          state={state}
          dispatch={dispatch}
          visibleAudiences={visibleAudiences}
          audiencesLoading={audiencesLoading}
        />
      ) : (
        <SingleAudience
          state={state}
          dispatch={dispatch}
          visibleAudiences={visibleAudiences}
          audiencesLoading={audiencesLoading}
        />
      )}

      <div className="rounded bg-muted/40 p-2 text-[11px] text-muted-foreground">
        ⓘ Sẽ tạo <strong>{total}</strong> adset ({M} budget × {P} audience)
      </div>

      <RestructureConfig state={state} dispatch={dispatch} />
    </div>
  );
}

function RestructureConfig({ state, dispatch }: { state: ComposerState; dispatch: Props["dispatch"] }) {
  const enabled = state.restructure_mode !== "";
  return (
    <div className={`rounded border p-2 ${enabled ? "border-amber-300 bg-amber-50/50" : "border-border/60 bg-card/40"}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Configuration
          </div>
          <div className="text-xs font-medium">Restructure created campaign</div>
        </div>
        <Switch
          id="composer-restructure"
          checked={enabled}
          onCheckedChange={(checked) =>
            dispatch({ type: "set_restructure_mode", mode: checked ? "A" : "" })
          }
        />
      </div>
      <ToggleGroup
        type="single"
        size="sm"
        value={state.restructure_mode}
        disabled={!enabled}
        onValueChange={(value) => {
          if (value === "A" || value === "B") {
            dispatch({ type: "set_restructure_mode", mode: value });
          }
        }}
        className="justify-start"
      >
        <ToggleGroupItem value="A" aria-label="Split by Adset" className="h-7 px-2 text-xs">
          Split by Adset
        </ToggleGroupItem>
        <ToggleGroupItem value="B" aria-label="Split by Ad Group" className="h-7 px-2 text-xs">
          Split by Ad Group
        </ToggleGroupItem>
      </ToggleGroup>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Affects how preview groups generated adsets/creative groups into campaigns.
      </p>
    </div>
  );
}

function SingleBudget({
  state,
  dispatch,
  adsetBudgetLimit,
}: {
  state: ComposerState;
  dispatch: Props["dispatch"];
  adsetBudgetLimit?: number;
}) {
  return (
    <div>
      <Label htmlFor="composer-budget">Daily budget per adset ($) *</Label>
      <Input
        id="composer-budget"
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        value={state.daily_budgets[0] ?? ""}
        max={adsetBudgetLimit}
        onChange={(e) => dispatch({ type: "set_budget_at", index: 0, value: clampBudget(e.target.value, adsetBudgetLimit) })}
        className="h-8 text-sm"
      />
    </div>
  );
}

function BudgetRepeater({
  state,
  dispatch,
  adsetBudgetLimit,
}: {
  state: ComposerState;
  dispatch: Props["dispatch"];
  adsetBudgetLimit?: number;
}) {
  return (
    <div className="space-y-1">
      <Label>Daily budgets ($) *</Label>
      {state.daily_budgets.map((b, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            type="number"
            min={1}
            max={adsetBudgetLimit}
            step={1}
            inputMode="numeric"
            value={b}
            onChange={(e) => dispatch({ type: "set_budget_at", index: i, value: clampBudget(e.target.value, adsetBudgetLimit) })}
            className="h-8 text-sm"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => dispatch({ type: "remove_budget", index: i })}
            disabled={state.daily_budgets.length <= 1}
            aria-label="Remove budget"
            className="h-8 w-8"
          >
            <XIcon className="h-3 w-3" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => dispatch({ type: "add_budget" })}
        className="h-7 px-2 text-xs"
      >
        <PlusIcon className="mr-1 h-3 w-3" /> Add budget
      </Button>
    </div>
  );
}

function SingleAudience({
  state, dispatch, visibleAudiences, audiencesLoading,
}: {
  state: ComposerState;
  dispatch: Props["dispatch"];
  visibleAudiences: Props["audiences"];
  audiencesLoading?: boolean;
}) {
  return (
    <div>
      <Label htmlFor="composer-audience" className="flex items-center gap-1">
        <span>Saved audience *</span>
        {audiencesLoading ? <Loader2Icon className="h-3 w-3 animate-spin text-muted-foreground" /> : null}
      </Label>
      <AudienceSelect
        id="composer-audience"
        value={state.saved_audience_ids[0] ?? ""}
        onChange={(id) => dispatch({ type: "set_audience_at", index: 0, id })}
        visibleAudiences={visibleAudiences}
        audiencesLoading={audiencesLoading}
        markets={state.markets}
      />
    </div>
  );
}

function AudienceRepeater({
  state, dispatch, visibleAudiences, audiencesLoading,
}: {
  state: ComposerState;
  dispatch: Props["dispatch"];
  visibleAudiences: Props["audiences"];
  audiencesLoading?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor="composer-audience-0" className="flex items-center gap-1">
        <span>Saved audiences *</span>
        {audiencesLoading ? <Loader2Icon className="h-3 w-3 animate-spin text-muted-foreground" /> : null}
      </Label>
      {state.saved_audience_ids.map((id, i) => (
        <div key={i} className="flex items-center gap-1">
          <AudienceSelect
            id={`composer-audience-${i}`}
            label={i === 0 ? "Saved audience" : `Saved audience ${i + 1}`}
            value={id}
            onChange={(next) => {
              if (next && state.saved_audience_ids.some((selected, idx) => idx !== i && selected === next)) {
                return;
              }
              dispatch({ type: "set_audience_at", index: i, id: next });
            }}
            visibleAudiences={visibleAudiences}
            audiencesLoading={audiencesLoading}
            markets={state.markets}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => dispatch({ type: "remove_audience", index: i })}
            disabled={state.saved_audience_ids.length <= 1}
            aria-label="Remove audience"
            className="h-8 w-8"
          >
            <XIcon className="h-3 w-3" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => dispatch({ type: "add_audience" })}
        className="h-7 px-2 text-xs"
      >
        <PlusIcon className="mr-1 h-3 w-3" /> Add audience
      </Button>
    </div>
  );
}

function AudienceSelect({
  id, label, value, onChange, visibleAudiences, audiencesLoading, markets,
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (id: string) => void;
  visibleAudiences: Props["audiences"];
  audiencesLoading?: boolean;
  markets: string[];
}) {
  const stillVisible = visibleAudiences.some((a) => a.id === value);
  const effective = stillVisible ? value : "";
  return (
    <select
      id={id}
      aria-label={label}
      value={effective}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-8 rounded-md border px-2 text-sm"
    >
      <option value="">
        {audiencesLoading && !visibleAudiences.length
          ? "Loading audiences…"
          : visibleAudiences.length === 0 && markets.length > 0
            ? "No audience matches selected markets"
            : "Select audience…"}
      </option>
      {visibleAudiences.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
}

function clampInt(raw: string): number {
  if (raw === "") return 0;
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function clampBudget(raw: string, limit?: number): number {
  const value = clampInt(raw);
  if (!limit || limit <= 0) return value;
  return Math.min(value, limit);
}
