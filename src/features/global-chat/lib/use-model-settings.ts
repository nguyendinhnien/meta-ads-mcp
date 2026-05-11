"use client";

import useLocalStorage from "@/lib/hooks/use-localstorage";

const STORAGE_KEY = "globalChat.modelSettings";

export interface ModelSettings {
  model: string;
  thinking: boolean;
  plan: boolean;
}

const DEFAULT: ModelSettings = {
  model: "claude-sonnet-4-6",
  thinking: false,
  plan: false,
};

export function useModelSettings() {
  const [settings, setSettings] = useLocalStorage<ModelSettings>(STORAGE_KEY, DEFAULT);
  return { settings, setSettings };
}

const SHORT_NAMES: Record<string, string> = {
  "claude-sonnet-4-6": "Sonnet 4.6",
  "claude-opus-4-6": "Opus 4.6",
  "claude-haiku-4-5": "Haiku 4.5",
};

export function modelShortName(model: string): string {
  return SHORT_NAMES[model] ?? model;
}
