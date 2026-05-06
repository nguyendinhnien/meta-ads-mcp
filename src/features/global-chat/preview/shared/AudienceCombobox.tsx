"use client";

import { useState } from "react";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface Props {
  value: string | null;
  onChange: (audienceId: string | null) => void;
  audiences: Array<{ id: string; name: string }>;
  loading?: boolean;
  disabled?: boolean;
  // Optional aria-label for screen readers; the trigger is otherwise
  // labelled by the parent FieldRow's <Label>.
  ariaLabel?: string;
}

const NO_AUDIENCE = "__none__";

// Searchable picker for workspace saved audiences. Trigger looks like a
// shadcn Select; the dropdown is a Popover-hosted Command palette so users
// can type to filter long audience lists.
export function AudienceCombobox({ value, onChange, audiences, loading, disabled, ariaLabel }: Props) {
  const [open, setOpen] = useState(false);
  const selected = value ? audiences.find((a) => a.id === value) : null;
  const triggerLabel = loading
    ? "Loading…"
    : selected
      ? selected.name
      : value
        ? value // Unknown id — show raw so the user knows something is set.
        : "(no audience)";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          disabled={disabled || loading}
          className="h-8 w-full justify-between text-xs font-normal"
        >
          <span className={cn("truncate", !selected && !value && "italic text-muted-foreground")}>
            {triggerLabel}
          </span>
          <ChevronsUpDownIcon className="h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[min(360px,calc(100vw-2rem))] min-w-[280px] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search audience…" className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty>Không tìm thấy audience.</CommandEmpty>
            <CommandGroup>
              {audiences.map((aud) => (
                <CommandItem
                  key={aud.id}
                  value={`${aud.name} ${aud.id}`}
                  onSelect={() => {
                    onChange(aud.id);
                    setOpen(false);
                  }}
                  className="items-start gap-2 text-xs"
                >
                  <CheckIcon
                    className={cn(
                      "mt-0.5 h-3 w-3 shrink-0",
                      value === aud.id ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="truncate">{aud.name}</div>
                    <div className="truncate font-mono text-[10px] text-muted-foreground/70">
                      {aud.id}
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              <CommandItem
                value={NO_AUDIENCE}
                onSelect={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className="text-xs italic text-muted-foreground"
              >
                <CheckIcon
                  className={cn("mr-2 h-3 w-3", value === null ? "opacity-100" : "opacity-0")}
                />
                (no audience)
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
