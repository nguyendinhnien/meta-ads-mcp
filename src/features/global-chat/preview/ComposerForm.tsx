"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import type { AssetConfig } from "@/lib/types";
import { CompactStepper, type CompactStepConfig } from "./composer/CompactStepper";
import {
  INITIAL_COMPOSER_STATE,
  composerReducer,
  isStep1Valid,
  isStep2Valid,
  isStep3Valid,
  toComposerSpec,
  type ComposerRestructureMode,
} from "./composer/composer-state";
import { StepAdsets } from "./composer/steps/StepAdsets";
import { StepCampaignBasics } from "./composer/steps/StepCampaignBasics";
import { StepCreatives } from "./composer/steps/StepCreatives";
import { StepReview } from "./composer/steps/StepReview";

interface Props {
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  // `haveEvent` (1/0) lets the form hide apps that don't support the
  // selected non-MAI optimization goal — same rule as legacy
  // campaign-creator/update-campaign.tsx.
  apps: Array<{ code: string; name: string; platform?: string; haveEvent?: number }>;
  pages: Array<{ code: string; name: string }>;
  // `active` + `targeting` required so the form can filter by selected
  // market via validSavedAudiences — same rule the clarification widget
  // applies for options_source=audiences.
  audiences: Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
  submitting?: boolean;
  audiencesLoading?: boolean;
  adsetBudgetLimit?: number;
  onSubmit: (spec: ComposerSpec) => void;
  onCancel: () => void;
  // Seeds the form when the intent-gate pre-fills with values parsed from
  // the agent's tool trail (see derive-composer-spec.ts). Leave unset for
  // the manual-composer entry path so the form starts blank.
  initialValues?: Partial<ComposerSpec>;
  // Optional label overrides so the intent-gate variant can relabel without
  // forking the form. Defaults match the manual-composer copy.
  title?: string;
  submitLabel?: string;
  cancelLabel?: string;
}

export type ComposerSpec = {
  game_id: string;
  country_codes: string[];
  objective: string;
  optimization_goal: string;
  adset_daily_budgets: number[];
  // Present + non-empty → CBO mode (campaigns × campaign_daily_budgets
  // fan-out). null / undefined / empty → ABO mode. A2 composer UI only
  // emits ABO; CBO picker lands with future multi-budget UX.
  campaign_daily_budgets?: number[] | null;
  saved_audience_ids: string[];
  creative_pack_ids: string[];
  // Per-adset-slot creative override (commit d8f59ce, sprint-6-w2).
  // Length must equal M*P row-major where M = adset_daily_budgets.length,
  // P = saved_audience_ids.length, indexed `bi*P + ai`. Inner arrays
  // non-empty, must be a subset of `creative_pack_ids` (the union/parent
  // field). Omit to fall back to BE's pre-d8f59ce behavior (all creatives
  // applied to every adset).
  asset_codes_per_adset?: string[][];
  // Forward-compatible companion to asset_codes_per_adset that preserves the
  // legacy ad group boundary. Needed by split-by-ad-group and group-level
  // creative edits; callers that only understand the old contract can still
  // consume asset_codes_per_adset above.
  creative_groups_per_adset?: CreativeGroupSpec[][];
  // Legacy campaign creator "Configuration" parity.
  // "A" = Split by Adset, "B" = Split by Ad Group. Omitted/null keeps the
  // default non-restructured campaign shape.
  restructure_mode?: Exclude<ComposerRestructureMode, ""> | null;
  status: "ACTIVE" | "PAUSED";
  app_code: string;
  page_code: string;
};

export type CreativeGroupSpec = {
  name: string;
  asset_codes: string[];
  titles: string[];
  bodies: string[];
  call_to_action: string;
  advantage_creative: Array<{
    code: string;
    customize?: Record<string, unknown>;
  }>;
};

const slotKey = (bi: number, ai: number) => `${bi}_${ai}`;
const groupKey = (bi: number, ai: number, groupId: string) => `${slotKey(bi, ai)}__${groupId}`;

export function ComposerForm({
  games, countries, apps, pages, audiences,
  submitting, audiencesLoading, adsetBudgetLimit,
  onSubmit, onCancel,
  initialValues,
  title = "Create campaign",
  submitLabel = "Build preview",
  cancelLabel = "Cancel",
}: Props) {
  const [state, dispatch] = useReducer(composerReducer, INITIAL_COMPOSER_STATE);

  // Local store for full AssetConfig metadata (thumbnails) keyed per slot.
  // composer-state only carries codes; this parallel map keeps thumbnails
  // alive across step navigation so the picker shows them when revisited.
  const [assetsBySlot, setAssetsBySlot] = useState<Record<string, AssetConfig[]>>({});
  const [sharedAssets, setSharedAssets] = useState<AssetConfig[]>([]);

  // Seed once when initialValues lands (agent prefill). Re-run only if the
  // prefill object identity changes — the parent passes a stable ref.
  useEffect(() => {
    if (initialValues) {
      dispatch({ type: "seed_from_spec", spec: initialValues });
    }
  }, [initialValues]);

  useEffect(() => {
    if (!state.app_code || state.platform) return;
    const selectedApp = apps.find((a) => a.code === state.app_code);
    if (selectedApp?.platform) {
      dispatch({ type: "set_field", field: "platform", value: normalizePlatform(selectedApp.platform) });
    }
  }, [apps, state.app_code, state.platform]);

  const setGroupAssets = (bi: number, ai: number, groupId: string, assets: AssetConfig[]) => {
    setAssetsBySlot((prev) => ({ ...prev, [groupKey(bi, ai, groupId)]: assets }));
    dispatch({
      type: "set_group_creatives",
      bi,
      ai,
      groupId,
      codes: assets.map((a) => a.assetCode),
    });
  };

  const handleSetSharedAssets = (assets: AssetConfig[]) => {
    setSharedAssets(assets);
    dispatch({ type: "set_shared_creatives", codes: assets.map((a) => a.assetCode) });
  };

  const prefilledCount = initialValues?.creative_pack_ids?.length ?? 0;

  const steps: CompactStepConfig[] = useMemo(
    () => [
      {
        id: "campaign",
        title: "Campaign basics",
        body: (
          <StepCampaignBasics
            state={state}
            dispatch={dispatch}
            games={games}
            countries={countries}
            apps={apps}
            pages={pages}
          />
        ),
        validate: () =>
          isStep1Valid(state)
            ? true
            : { isValid: false, errors: ["Platform, App và Page là bắt buộc."] },
      },
      {
        id: "adsets",
        title: "Adsets",
        body: (
          <StepAdsets
            state={state}
            dispatch={dispatch}
            audiences={audiences}
            audiencesLoading={audiencesLoading}
            adsetBudgetLimit={adsetBudgetLimit}
          />
        ),
        validate: () => {
          const errors: string[] = [];
          if (state.saved_audience_ids.length === 0 || state.saved_audience_ids.some((id) => id === "")) {
            errors.push("Mỗi adset phải chọn audience.");
          }
          if (state.daily_budgets.length === 0 || state.daily_budgets.some((b) => b <= 0)) {
            errors.push("Daily budget phải lớn hơn 0.");
          }
          return errors.length === 0 ? true : { isValid: false, errors };
        },
      },
      {
        id: "creatives",
        title: "Creatives",
        body: (
          <StepCreatives
            state={state}
            dispatch={dispatch}
            assetsBySlot={assetsBySlot}
            sharedAssets={sharedAssets}
            setGroupAssets={setGroupAssets}
            setSharedAssets={handleSetSharedAssets}
            submitting={submitting}
            prefilledCount={prefilledCount}
          />
        ),
        validate: () =>
          isStep3Valid(state)
            ? true
            : { isValid: false, errors: ["Mỗi adset phải có ít nhất 1 creative."] },
      },
      {
        id: "review",
        title: "Review",
        body: (
          <StepReview
            state={state}
            games={games}
            countries={countries}
            apps={apps}
            pages={pages}
            audiences={audiences}
          />
        ),
      },
    ],
    [state, games, countries, apps, pages, audiences, audiencesLoading, assetsBySlot, sharedAssets, submitting, prefilledCount],
  );

  const handleSubmit = () => {
    if (!isStep1Valid(state) || !isStep2Valid(state) || !isStep3Valid(state)) return;
    onSubmit(toComposerSpec(state));
  };

  return (
    <div className="p-4 space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
      <CompactStepper
        steps={steps}
        submitLabel={submitLabel}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={onCancel}
        cancelLabel={cancelLabel}
      />
    </div>
  );
}

function normalizePlatform(platform: string): string {
  const lower = platform.trim().toLowerCase();
  if (lower === "ios") return "iOS";
  if (lower === "android") return "Android";
  return platform.trim();
}
