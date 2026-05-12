"use client";
import {
  UserConfig,
  AppConfig,
  CountryConfig,
  PageConfig,
  WorkspaceConfig,
  GameConfig,
  LimitConfig,
  AdAccountConfig,
  AdvantageCreativeConfig,
  CrossWorkspaceScope,
} from "@/lib/types";
import useLocalStorage from "@/lib/hooks/use-localstorage";
import { providerFactory } from "@/lib/provider-factory";
import { GoogleCurrencyConstant } from "@/lib/types-gg";

// Shape ChoiceWidgetBody reads when `options_source === "audiences"`. We keep
// it loose here (rather than importing a tighter SavedAudience type) because
// the FB response may carry extra fields and we want forward-compat.
export type SavedAudienceEntry = {
  id: string;
  name: string;
  active?: boolean;
  targeting?: unknown;
};

// Define or import the Keys type
type Keys = {
  options: {
    campaigns: {
      layout: string;
    };
    workspace: {
      layout: string;
    };
  };
  userInfo?: UserConfig;
  apps?: AppConfig[];
  pages?: PageConfig[];
  countries?: CountryConfig[];
  workspace?: WorkspaceConfig;
  games?: GameConfig[];
  limits?: LimitConfig[];
  adAccounts?: AdAccountConfig[];
  advantageCreatives?: AdvantageCreativeConfig[];
  crossWorkspaceScope?: CrossWorkspaceScope;
  // Populated by useComposerCatalog after a saved-audiences fetch so clarification
  // widgets with `options_source: "audiences"` can resolve the list + targeting.
  audiences?: SavedAudienceEntry[];
  creator?: any;
  creator_adset?: any;
  creator_ad?: any;
  googleAdAccounts?: any[];
  googleLanguages?: any[];
  googleLocations?: any[];
  googleCurrencies?: GoogleCurrencyConstant[];
};

const [KeysProvider, useKeys] = providerFactory(() => {
  const [keys, setKeys] = useLocalStorage<Keys>("the_creator_keys", {
    options: {
      campaigns: {
        layout: "list",
      },
      workspace: {
        layout: "board",
      },
    },
    apps: [],
    pages: [],
    games: [],
    countries: [],
    creator: {},
    creator_adset: {},
    creator_ad: {},
    googleAdAccounts: [],
    googleLanguages: [],
    googleLocations: [],
    googleCurrencies: [],
  });

  return {
    keys,
    setKeys,
  };
});

export { KeysProvider, useKeys };
