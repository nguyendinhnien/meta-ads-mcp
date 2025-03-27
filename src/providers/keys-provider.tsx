"use client";
import { UserConfig, AppConfig, CountryConfig, PageConfig, WorkspaceConfig } from "@/lib/types";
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
  });

  return {
    keys,
    setKeys,
  };
});

export { KeysProvider, useKeys };
