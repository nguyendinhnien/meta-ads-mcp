"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { QUICK_ACTIONS, type QuickAction } from "../lib/quick-actions";
import { useAgentScope } from "../lib/use-agent-scope";

interface Props {
  /**
   * Prefill the composer with the picked option text. Each chip's
   * popover lists 3 preset prompts; clicking one prefills + switches
   * agent so the user can submit immediately or edit.
   */
  onPick: (template: string) => void;
  onOpenComposer?: () => void;
}

/**
 * Welcome-screen quick action chips. Each chip opens a popover with 3
 * preset prompts written from a UA Manager's lens — agent-led
 * recommendations the user picks instead of typing from scratch. Picking
 * an option (a) switches to the agent that handles that intent and (b)
 * prefills the composer.
 */
export function WelcomeQuickChips({ onPick, onOpenComposer }: Props) {
  return (
    <div className="flex flex-wrap justify-center gap-2 px-3 pb-4 pt-1">
      {QUICK_ACTIONS.map((action) => (
        <QuickActionChip key={action.id} action={action} onPick={onPick} />
      ))}
      {onOpenComposer ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenComposer}
          className="rounded-full gap-2 text-xs font-normal"
        >
          <span aria-hidden>📋</span>
          <span>Campaign Composer</span>
        </Button>
      ) : null}
    </div>
  );
}

function QuickActionChip({
  action,
  onPick,
}: {
  action: QuickAction;
  onPick: (template: string) => void;
}) {
  const { setActiveAgent } = useAgentScope();
  const [open, setOpen] = useState(false);

  const handlePick = (template: string) => {
    setActiveAgent(action.agent);
    onPick(template);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full gap-2 text-xs font-normal"
        >
          <span aria-hidden>{action.icon}</span>
          <span>
            {action.label}
            {action.betaBadge ? " · beta" : ""}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-80 p-1">
        <div className="flex flex-col">
          {action.options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => handlePick(option)}
              className="rounded-md px-3 py-2 text-left text-xs leading-relaxed text-foreground/80 hover:bg-muted hover:text-foreground"
            >
              {option}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
