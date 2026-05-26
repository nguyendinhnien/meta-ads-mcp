"use client";

import { useState } from "react";
import { SparklesIcon, BrainIcon, ListTodoIcon, CheckIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useModelSettings, modelShortName } from "../lib/use-model-settings";

const MODELS = [
  { id: "claude-sonnet-4-6",   name: "Sonnet 4.6",        desc: "Balanced · Great for most tasks" },
  { id: "claude-haiku-4-5",    name: "Haiku 4.5",          desc: "Fast · Cost efficient" },
  { id: "claude-opus-4-6",     name: "Opus 4.6",           desc: "Complex tasks · Higher cost", disabled: true, badge: "Soon" },
  { id: "gemini/gemini-2.5-flash", name: "Gemini 2.5 Flash", desc: "Google · Fast & multimodal", disabled: true, badge: "Soon" },
] as const;

export function ModelSettingsDropdown() {
  const { settings, setSettings } = useModelSettings();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-muted/70"
          aria-label="Model settings"
        >
          <SparklesIcon className="size-3.5 text-primary" />
          <span>{modelShortName(settings.model)}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-0">
        {/* Toggles */}
        <div className="space-y-0.5 p-2">
          <div className="flex items-center justify-between rounded-md px-2 py-2 hover:bg-muted/50">
            <div className="flex items-center gap-2 text-sm">
              <BrainIcon className="size-4 text-muted-foreground" />
              <span>Thinking</span>
            </div>
            <Switch
              checked={settings.thinking}
              onCheckedChange={(v) => setSettings((s) => ({ ...s, thinking: v }))}
              aria-label="Toggle thinking"
            />
          </div>
          <div className="flex items-center justify-between rounded-md px-2 py-2 opacity-50">
            <div className="flex items-center gap-2 text-sm">
              <ListTodoIcon className="size-4 text-muted-foreground" />
              <span>Plan</span>
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Soon</span>
            </div>
            <Switch checked={false} disabled aria-label="Toggle plan" />
          </div>
        </div>

        <div className="border-t" />

        {/* Model list */}
        <div className="p-2">
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={"disabled" in m && m.disabled}
              onClick={() => {
                setSettings((s) => ({ ...s, model: m.id }));
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-start gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted/50",
                settings.model === m.id && "bg-muted",
                "disabled" in m && m.disabled && "cursor-not-allowed opacity-40",
              )}
            >
              <CheckIcon
                className={cn("mt-0.5 size-3.5 shrink-0", settings.model === m.id ? "opacity-100" : "opacity-0")}
              />
              <div>
                <p className="text-sm font-medium">
                  {m.name}
                  {"disabled" in m && m.disabled && (
                    <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{m.badge}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{m.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
