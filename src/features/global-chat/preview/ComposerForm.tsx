"use client";

import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  COMPOSER_OBJECTIVES,
  COMPOSER_OPTIMIZATION_GOALS,
  COMPOSER_DEFAULT,
} from "./composer-field-registry";

interface Props {
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  creatives: Array<{ code: string; name: string }>;
  submitting?: boolean;
  onSubmit: (payload: ComposerPayload) => void;
  onCancel: () => void;
}

export type ComposerPayload = {
  game: string;
  market: string;
  objective: string;
  optimization_goal: string;
  daily_budget: number;
  audience_id: string;
  creative_ref: string;
  status: "ACTIVE" | "PAUSED";
  source: "composer_form";
};

export function ComposerForm({ games, countries, audiences, creatives, submitting, onSubmit, onCancel }: Props) {
  const [game, setGame] = useState("");
  const [market, setMarket] = useState("");
  const [objective, setObjective] = useState<string>(COMPOSER_DEFAULT.objective);
  const [optimizationGoal, setOptimizationGoal] = useState<string>(COMPOSER_DEFAULT.optimization_goal);
  const [dailyBudget, setDailyBudget] = useState<number>(COMPOSER_DEFAULT.daily_budget);
  const [audienceId, setAudienceId] = useState("");
  const [creativeRef, setCreativeRef] = useState("");
  const [active, setActive] = useState(true);

  const canSubmit = Boolean(game && market && audienceId && creativeRef && dailyBudget > 0);

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      game,
      market,
      objective,
      optimization_goal: optimizationGoal,
      daily_budget: dailyBudget,
      audience_id: audienceId,
      creative_ref: creativeRef,
      status: active ? "ACTIVE" : "PAUSED",
      source: "composer_form",
    });
  };

  return (
    <div className="p-4 space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Create campaign</div>

      <div className="space-y-2 text-xs">
        <div>
          <Label htmlFor="game">Game</Label>
          <select id="game" value={game} onChange={(e) => setGame(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select game…</option>
            {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="market">Market</Label>
          <select id="market" value={market} onChange={(e) => setMarket(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select market…</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="objective">Objective</Label>
          <select id="objective" value={objective} onChange={(e) => setObjective(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            {COMPOSER_OBJECTIVES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="optimization-goal">Optimization goal</Label>
          <select id="optimization-goal" value={optimizationGoal} onChange={(e) => setOptimizationGoal(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            {COMPOSER_OPTIMIZATION_GOALS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="daily-budget">Daily budget ($)</Label>
          <Input
            id="daily-budget"
            type="number"
            min={1}
            value={dailyBudget}
            onChange={(e) => setDailyBudget(Number(e.target.value))}
            className="h-8 text-sm"
          />
        </div>
        <div>
          <Label htmlFor="saved-audience">Saved audience</Label>
          <select id="saved-audience" value={audienceId} onChange={(e) => setAudienceId(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select audience…</option>
            {audiences.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="creative-pack">Creative pack</Label>
          <select id="creative-pack" value={creativeRef} onChange={(e) => setCreativeRef(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select creative…</option>
            {creatives.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Switch checked={active} onCheckedChange={setActive} />
          <span className="text-sm font-medium">{active ? "ACTIVE" : "PAUSED"}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={!canSubmit || submitting} className="flex-1">
          {submitting ? (
            <><Loader2Icon className="h-4 w-4 mr-2 animate-spin" />Building preview…</>
          ) : (
            "Build preview"
          )}
        </Button>
      </div>
    </div>
  );
}
