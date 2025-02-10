"use client";
import useLocalStorage from "@/lib/hooks/use-localstorage";
import { providerFactory } from "@/lib/provider-factory";
import { UserConfig, AppConfig, CountryConfig } from "@/lib/types";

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
  countries?: CountryConfig[];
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
