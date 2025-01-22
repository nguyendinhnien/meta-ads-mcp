"use client";
import useLocalStorage from "@/lib/hooks/use-localstorage";
import { providerFactory } from "@/lib/provider-factory";
import { UserConfig } from "@/lib/types";

// Define or import the Keys type
type Keys = {
  options: object;
  userInfo?: UserConfig;
};

const [KeysProvider, useKeys] = providerFactory(() => {
  const [keys, setKeys] = useLocalStorage<Keys>("the_creator_keys", {
    options: {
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
