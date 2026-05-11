import { COMPOSER_DEFAULT, COMPOSER_FIXED_OBJECTIVE } from "../composer-field-registry";
import type { ComposerSpec, CreativeGroupSpec } from "../ComposerForm";

export type AxisMode = "vary_audience" | "vary_budget" | "matrix";
export type ComposerRestructureMode = "" | "A" | "B";

export type CreativeGroup = CreativeGroupSpec & {
  id: string;
};

// Slot creatives are keyed by composite "bi_ai" so user's per-slot picks
// survive add/remove on either axis and mode switches without re-derivation.
export type ComposerState = {
  // workspace_code + ad_account_id are user-pickable scope so cross-workspace
  // agent redirect (Sprint 6 W3 BE) can carry the right scope through to
  // catalog filtering (apps/pages/games/countries) and saved audiences fetch.
  workspace_code: string;
  ad_account_id: string;
  game_id: string;
  markets: string[];
  platform: string;
  app_code: string;
  page_code: string;
  status: "ACTIVE" | "PAUSED";
  optimization_goal: string;
  axis_mode: AxisMode;
  restructure_mode: ComposerRestructureMode;
  daily_budgets: number[];                   // length = M
  saved_audience_ids: string[];              // length = P
  asset_codes_by_slot: Record<string, string[]>;
  creative_groups_by_slot: Record<string, CreativeGroup[]>;
  share_creatives_across_slots: boolean;
  shared_asset_codes: string[];
};

export const INITIAL_COMPOSER_STATE: ComposerState = {
  workspace_code: "",
  ad_account_id: "",
  game_id: "",
  markets: [],
  platform: "",
  app_code: "",
  page_code: "",
  status: "ACTIVE",
  optimization_goal: COMPOSER_DEFAULT.optimization_goal,
  axis_mode: "vary_audience",
  restructure_mode: "",
  daily_budgets: [COMPOSER_DEFAULT.daily_budget],
  saved_audience_ids: [""],
  asset_codes_by_slot: {},
  creative_groups_by_slot: {},
  share_creatives_across_slots: false,
  shared_asset_codes: [],
};

export type CampaignField =
  | "workspace_code"
  | "ad_account_id"
  | "game_id"
  | "platform"
  | "app_code"
  | "page_code"
  | "status"
  | "optimization_goal";

export type ComposerAction =
  | { type: "set_field"; field: CampaignField; value: string }
  | { type: "toggle_market"; code: string }
  | { type: "remove_market"; code: string }
  | { type: "set_axis_mode"; mode: AxisMode }
  | { type: "set_restructure_mode"; mode: ComposerRestructureMode }
  | { type: "add_audience" }
  | { type: "remove_audience"; index: number }
  | { type: "set_audience_at"; index: number; id: string }
  | { type: "add_budget" }
  | { type: "remove_budget"; index: number }
  | { type: "set_budget_at"; index: number; value: number }
  | { type: "set_slot_creatives"; bi: number; ai: number; codes: string[] }
  | { type: "add_creative_group"; bi: number; ai: number }
  | { type: "remove_creative_group"; bi: number; ai: number; groupId: string }
  | { type: "rename_creative_group"; bi: number; ai: number; groupId: string; name: string }
  | {
      type: "update_creative_group_details";
      bi: number;
      ai: number;
      groupId: string;
      details: Partial<Pick<CreativeGroup, "name" | "titles" | "bodies" | "call_to_action" | "advantage_creative">>;
    }
  | { type: "set_group_creatives"; bi: number; ai: number; groupId: string; codes: string[] }
  | { type: "toggle_share_creatives" }
  | { type: "set_shared_creatives"; codes: string[] }
  | { type: "seed_from_spec"; spec: Partial<ComposerSpec> };

const slotKey = (bi: number, ai: number) => `${bi}_${ai}`;

export function composerReducer(state: ComposerState, action: ComposerAction): ComposerState {
  switch (action.type) {
    case "set_field":
      return { ...state, [action.field]: action.value };

    case "toggle_market": {
      const selected = state.markets.includes(action.code);
      return {
        ...state,
        markets: selected
          ? state.markets.filter((code) => code !== action.code)
          : [...state.markets, action.code],
      };
    }

    case "remove_market":
      return { ...state, markets: state.markets.filter((code) => code !== action.code) };

    case "set_axis_mode": {
      // Mode switch realigns budget/audience array sizes so M and P always
      // match the mode's expected axis cardinality.
      if (action.mode === "vary_audience") {
        return {
          ...state,
          axis_mode: action.mode,
          daily_budgets: state.daily_budgets.slice(0, 1).length === 0
            ? [COMPOSER_DEFAULT.daily_budget]
            : state.daily_budgets.slice(0, 1),
        };
      }
      if (action.mode === "vary_budget") {
        return {
          ...state,
          axis_mode: action.mode,
          saved_audience_ids: state.saved_audience_ids.slice(0, 1).length === 0
            ? [""]
            : state.saved_audience_ids.slice(0, 1),
        };
      }
      return { ...state, axis_mode: action.mode };
    }

    case "set_restructure_mode":
      return { ...state, restructure_mode: action.mode };

    case "add_audience":
      return { ...state, saved_audience_ids: [...state.saved_audience_ids, ""] };

    case "remove_audience": {
      if (state.saved_audience_ids.length <= 1) return state;
      const next = state.saved_audience_ids.filter((_, i) => i !== action.index);
      return { ...state, saved_audience_ids: next };
    }

    case "set_audience_at": {
      const next = state.saved_audience_ids.slice();
      next[action.index] = action.id;
      return { ...state, saved_audience_ids: next };
    }

    case "add_budget":
      return { ...state, daily_budgets: [...state.daily_budgets, COMPOSER_DEFAULT.daily_budget] };

    case "remove_budget": {
      if (state.daily_budgets.length <= 1) return state;
      const next = state.daily_budgets.filter((_, i) => i !== action.index);
      return { ...state, daily_budgets: next };
    }

    case "set_budget_at": {
      const next = state.daily_budgets.slice();
      next[action.index] = action.value;
      return { ...state, daily_budgets: next };
    }

    case "set_slot_creatives": {
      const key = slotKey(action.bi, action.ai);
      return {
        ...state,
        asset_codes_by_slot: { ...state.asset_codes_by_slot, [key]: action.codes },
        creative_groups_by_slot: {
          ...state.creative_groups_by_slot,
          [key]: [createCreativeGroup("group_1", "Ad Group #1", action.codes)],
        },
      };
    }

    case "add_creative_group": {
      const key = slotKey(action.bi, action.ai);
      const groups = ensureSlotGroups(state, key);
      const id = nextGroupId(groups);
      return {
        ...state,
        creative_groups_by_slot: {
          ...state.creative_groups_by_slot,
          [key]: [...groups, createCreativeGroup(id, `Ad Group #${groups.length + 1}`)],
        },
      };
    }

    case "remove_creative_group": {
      const key = slotKey(action.bi, action.ai);
      const groups = ensureSlotGroups(state, key).filter((group) => group.id !== action.groupId);
      const flattened = groups.flatMap((group) => group.asset_codes);
      return {
        ...state,
        asset_codes_by_slot: { ...state.asset_codes_by_slot, [key]: flattened },
        creative_groups_by_slot: { ...state.creative_groups_by_slot, [key]: groups },
      };
    }

    case "rename_creative_group": {
      const key = slotKey(action.bi, action.ai);
      const groups = ensureSlotGroups(state, key).map((group) =>
        group.id === action.groupId
          ? { ...group, name: action.name || group.name }
          : group,
      );
      return {
        ...state,
        creative_groups_by_slot: { ...state.creative_groups_by_slot, [key]: groups },
      };
    }

    case "update_creative_group_details": {
      const key = slotKey(action.bi, action.ai);
      const groups = ensureSlotGroups(state, key).map((group) =>
        group.id === action.groupId
          ? normalizeCreativeGroup({
              ...group,
              ...action.details,
              name: action.details.name !== undefined ? action.details.name : group.name,
            })
          : group,
      );
      return {
        ...state,
        creative_groups_by_slot: { ...state.creative_groups_by_slot, [key]: groups },
      };
    }

    case "set_group_creatives": {
      const key = slotKey(action.bi, action.ai);
      const groups = ensureSlotGroups(state, key).map((group) =>
        group.id === action.groupId
          ? { ...group, asset_codes: action.codes }
          : group,
      );
      return {
        ...state,
        asset_codes_by_slot: { ...state.asset_codes_by_slot, [key]: groups.flatMap((group) => group.asset_codes) },
        creative_groups_by_slot: { ...state.creative_groups_by_slot, [key]: groups },
      };
    }

    case "toggle_share_creatives":
      return { ...state, share_creatives_across_slots: !state.share_creatives_across_slots };

    case "set_shared_creatives":
      return { ...state, shared_asset_codes: action.codes };

    case "seed_from_spec":
      return seedFromSpec(state, action.spec);

    default:
      return state;
  }
}

// Maps a partial ComposerSpec (e.g. from agent prefill) onto current state.
// Multi-adset hint isn't expressed in the legacy spec shape; we treat budgets
// + audience as scalars and broadcast creatives across all slots via the share
// toggle so prefill survives even when user later expands the matrix.
function seedFromSpec(state: ComposerState, spec: Partial<ComposerSpec>): ComposerState {
  const next: ComposerState = { ...state };
  if (spec.workspace_code !== undefined) next.workspace_code = spec.workspace_code;
  if (spec.ad_account_id !== undefined) next.ad_account_id = spec.ad_account_id;
  if (spec.game_id !== undefined) next.game_id = spec.game_id;
  if (spec.country_codes && spec.country_codes.length > 0) next.markets = spec.country_codes.slice();
  if (spec.app_code !== undefined) next.app_code = spec.app_code;
  if (spec.page_code !== undefined) next.page_code = spec.page_code;
  if (spec.optimization_goal !== undefined) next.optimization_goal = spec.optimization_goal;
  if (spec.status !== undefined) next.status = spec.status;
  if (spec.restructure_mode === "A" || spec.restructure_mode === "B") {
    next.restructure_mode = spec.restructure_mode;
  }
  if (spec.adset_daily_budgets && spec.adset_daily_budgets.length > 0) {
    next.daily_budgets = spec.adset_daily_budgets.slice();
  }
  if (spec.saved_audience_ids && spec.saved_audience_ids.length > 0) {
    next.saved_audience_ids = spec.saved_audience_ids.slice();
  }
  if (spec.creative_pack_ids && spec.creative_pack_ids.length > 0) {
    next.share_creatives_across_slots = true;
    next.shared_asset_codes = spec.creative_pack_ids.slice();
  }
  return next;
}

export function slotCount(state: ComposerState): number {
  return state.daily_budgets.length * state.saved_audience_ids.length;
}

export function getSlotCreatives(state: ComposerState, bi: number, ai: number): string[] {
  if (state.share_creatives_across_slots) return state.shared_asset_codes;
  const key = slotKey(bi, ai);
  const groups = state.creative_groups_by_slot[key];
  if (groups && groups.length > 0) return groups.flatMap((group) => group.asset_codes);
  return state.asset_codes_by_slot[key] ?? [];
}

export function getSlotCreativeGroups(state: ComposerState, bi: number, ai: number): CreativeGroup[] {
  const key = slotKey(bi, ai);
  return ensureSlotGroups(state, key);
}

// Validation gates per step. Pure predicates so the stepper can run them
// before allowing forward navigation. Budget validation lives in step 2
// alongside the mode + repeater UI so users see the error in context.
export function isStep1Valid(s: ComposerState): boolean {
  return Boolean(s.platform && s.app_code && s.page_code);
}

// Catalog-aware Step 1 gate. Used by ComposerForm once the catalog finishes
// loading so an agent prefill that points to apps/pages the user does NOT
// have access to gets blocked at the stepper instead of silently passing
// because the codes were merely non-empty. During the loading phase callers
// should fall back to isStep1Valid so users aren't blocked prematurely.
//
// When `workspaces` / `adAccounts` are passed in the catalog, the gate
// also requires the corresponding state field (workspace_code / ad_
// account_id) to be set AND a member of the catalog list — that's the
// "picker rendered" mode. Omit those keys from the catalog and the gate
// stays in legacy single-workspace mode (no scope check).
export function isStep1ValidWithCatalog(
  s: ComposerState,
  catalog: {
    apps: ReadonlyArray<{ code: string }>;
    pages: ReadonlyArray<{ code: string }>;
    workspaces?: ReadonlyArray<{ workspaceCode: string }>;
    adAccounts?: ReadonlyArray<{ id: string }>;
  },
): boolean {
  if (!isStep1Valid(s)) return false;
  if (catalog.workspaces) {
    if (!s.workspace_code) return false;
    if (!catalog.workspaces.some((w) => w.workspaceCode === s.workspace_code)) return false;
  }
  if (catalog.adAccounts) {
    if (!s.ad_account_id) return false;
    if (!catalog.adAccounts.some((a) => a.id === s.ad_account_id)) return false;
  }
  if (!catalog.apps.some((a) => a.code === s.app_code)) return false;
  if (!catalog.pages.some((p) => p.code === s.page_code)) return false;
  return true;
}

export function isStep2Valid(s: ComposerState): boolean {
  if (s.saved_audience_ids.length === 0) return false;
  if (s.saved_audience_ids.some((id) => id === "")) return false;
  if (s.daily_budgets.length === 0) return false;
  return s.daily_budgets.every((b) => b > 0);
}

export function isStep3Valid(s: ComposerState): boolean {
  if (s.share_creatives_across_slots) return s.shared_asset_codes.length > 0;
  const M = s.daily_budgets.length;
  const P = s.saved_audience_ids.length;
  for (let bi = 0; bi < M; bi++) {
    for (let ai = 0; ai < P; ai++) {
      if (getSlotCreatives(s, bi, ai).length === 0) return false;
    }
  }
  return true;
}

// Builds the API body. Slots are emitted row-major (bi outer, ai inner) per
// BE contract from commit d8f59ce; index = bi*P + ai. The parent
// `creative_pack_ids` field stays as the deduped union (legacy alias BE
// accepts until 2026-05-19).
export function toComposerSpec(state: ComposerState): ComposerSpec {
  const M = state.daily_budgets.length;
  const P = state.saved_audience_ids.length;
  const perSlot: string[][] = [];
  const groupsPerSlot: CreativeGroupSpec[][] = [];
  for (let bi = 0; bi < M; bi++) {
    for (let ai = 0; ai < P; ai++) {
      const groups = state.share_creatives_across_slots
        ? [createCreativeGroup("group_1", "Ad Group #1", state.shared_asset_codes)]
        : ensureSlotGroups(state, slotKey(bi, ai));
      groupsPerSlot.push(groups.map(toCreativeGroupSpec));
      perSlot.push(groups.flatMap((group) => group.asset_codes));
    }
  }
  const union = Array.from(new Set(perSlot.flat()));
  return {
    ...(state.workspace_code ? { workspace_code: state.workspace_code } : {}),
    ...(state.ad_account_id ? { ad_account_id: state.ad_account_id } : {}),
    game_id: state.game_id,
    country_codes: state.markets,
    objective: COMPOSER_FIXED_OBJECTIVE,
    optimization_goal: state.optimization_goal,
    adset_daily_budgets: state.daily_budgets,
    campaign_daily_budgets: null,
    saved_audience_ids: state.saved_audience_ids,
    creative_pack_ids: union,
    asset_codes_per_adset: perSlot,
    creative_groups_per_adset: groupsPerSlot,
    status: state.status,
    app_code: state.app_code,
    page_code: state.page_code,
    ...(state.restructure_mode ? { restructure_mode: state.restructure_mode } : {}),
  };
}

function ensureSlotGroups(state: ComposerState, key: string): CreativeGroup[] {
  const groups = state.creative_groups_by_slot[key];
  if (groups && groups.length > 0) return groups.map(normalizeCreativeGroup);
  return [createCreativeGroup("group_1", "Ad Group #1", state.asset_codes_by_slot[key] ?? [])];
}

function nextGroupId(groups: CreativeGroup[]): string {
  const max = groups.reduce((acc, group) => {
    const match = /^group_(\d+)$/.exec(group.id);
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 0);
  return `group_${max + 1}`;
}

function createCreativeGroup(id: string, name: string, assetCodes: string[] = []): CreativeGroup {
  return {
    id,
    name,
    asset_codes: assetCodes,
    titles: [],
    bodies: [],
    call_to_action: "",
    advantage_creative: [],
  };
}

function normalizeCreativeGroup(group: CreativeGroup): CreativeGroup {
  return {
    ...group,
    name: group.name || "Ad Group",
    asset_codes: group.asset_codes ?? [],
    titles: group.titles ?? [],
    bodies: group.bodies ?? [],
    call_to_action: group.call_to_action ?? "",
    advantage_creative: group.advantage_creative ?? [],
  };
}

function toCreativeGroupSpec(group: CreativeGroup): CreativeGroupSpec {
  const normalized = normalizeCreativeGroup(group);
  return {
    name: normalized.name,
    asset_codes: normalized.asset_codes,
    titles: normalized.titles,
    bodies: normalized.bodies,
    call_to_action: normalized.call_to_action,
    advantage_creative: normalized.advantage_creative,
  };
}
