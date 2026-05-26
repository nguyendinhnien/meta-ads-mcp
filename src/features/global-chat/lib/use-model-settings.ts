"use client";

import { useCallback, useEffect } from "react";
import useLocalStorage from "@/lib/hooks/use-localstorage";

const STORAGE_KEY = "globalChat.modelSettings";
const LOCKED_MODEL_IDS = new Set(["claude-opus-4-6"]);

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

function normalizeModelSettings(settings: ModelSettings): ModelSettings {
  if (!LOCKED_MODEL_IDS.has(settings.model)) return settings;
  return { ...settings, model: DEFAULT.model };
}

export function useModelSettings() {
  const [settings, setStoredSettings] = useLocalStorage<ModelSettings>(STORAGE_KEY, DEFAULT);
  const normalizedSettings = normalizeModelSettings(settings);

  useEffect(() => {
    if (normalizedSettings !== settings) {
      setStoredSettings(normalizedSettings);
    }
  }, [normalizedSettings, settings, setStoredSettings]);

  const setSettings = useCallback(
    (value: ModelSettings | ((settings: ModelSettings) => ModelSettings)) => {
      setStoredSettings((previous) => {
        const normalizedPrevious = normalizeModelSettings(previous);
        const next = typeof value === "function" ? value(normalizedPrevious) : value;
        return normalizeModelSettings(next);
      });
    },
    [setStoredSettings],
  );

  return { settings: normalizedSettings, setSettings };
}

const SHORT_NAMES: Record<string, string> = {
  "claude-sonnet-4-6": "Sonnet 4.6",
  "claude-opus-4-6": "Opus 4.6",
  "claude-haiku-4-5": "Haiku 4.5",
};

export function modelShortName(model: string): string {
  return SHORT_NAMES[model] ?? model;
}
