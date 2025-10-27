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
  AdvantageCreativeConfig
} from "@/lib/types";
import useLocalStorage from "@/lib/hooks/use-localstorage";
import { providerFactory } from "@/lib/provider-factory";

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
  creator?: any;
  creator_adset?: any;
  creator_ad?: any;
  googleAdAccounts?: any[];
  googleLanguages?: any[];
  googleLocations?: any[];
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
  });

  return {
    keys,
    setKeys,
  };
});

export { KeysProvider, useKeys };
