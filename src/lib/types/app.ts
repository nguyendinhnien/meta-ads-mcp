// PRD-12 §5.5 admin-v2 apps catalog — types verified against BE
// (src/foundation/schemas.py:88-149 + admin_v2/apps.py).
// Natural key `appName` is immutable per BE; archive endpoint sets active=false (one-way).

export const APP_NAME_RE = /^[a-z][a-z0-9_]{0,63}$/;
export const ISO_MARKET_RE = /^[A-Z]{2,5}$/;

export const LTV_CURRENCIES = [
  "USD",
  "VND",
  "EUR",
  "JPY",
  "THB",
  "IDR",
  "SGD",
  "PHP",
] as const;
export type LtvCurrency = (typeof LTV_CURRENCIES)[number];

export const APP_NAME_MAX = 64;
export const GENRE_MAX = 64;
export const TARGET_MARKETS_MAX = 32;

export type App = {
  id: string;
  appName: string;
  genre: string | null;
  target_markets: string[];
  current_ltv_d30: number | null;
  ltv_currency: string;
  active: boolean;
  updated_at: string | null;
};

export type AppCreatePayload = {
  appName: string;
  genre?: string | null;
  target_markets: string[];
  current_ltv_d30?: number | null;
  ltv_currency: string;
};

export type AppUpdatePayload = {
  genre?: string | null;
  target_markets: string[];
  current_ltv_d30?: number | null;
  ltv_currency: string;
};

export type AppHistoryEntry = {
  id: string;
  app_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  changed_by: string;
  changed_at: string;
  change_reason: string | null;
};

export type AppListFilters = {
  q?: string;
  active?: "all" | "true" | "false";
};
