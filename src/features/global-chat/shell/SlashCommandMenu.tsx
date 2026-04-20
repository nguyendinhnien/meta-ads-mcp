"use client";

import { filterSlashCommands, type SlashCommand } from "../lib/slash-commands";

interface Props {
  filter: string;
  onSelect: (cmd: SlashCommand) => void;
}

export function SlashCommandMenu({ filter, onSelect }: Props) {
  const results = filterSlashCommands(filter);
  if (results.length === 0) return null;
  return (
    <div className="absolute bottom-full mb-1 left-0 w-72 rounded-md border bg-popover shadow-md z-50 py-1">
      {results.map((cmd) => (
        <button
          key={cmd.cmd}
          type="button"
          onClick={() => onSelect(cmd)}
          className="w-full text-left px-3 py-1.5 text-sm hover:bg-accent flex justify-between items-center"
        >
          <span className="font-mono">{cmd.cmd}</span>
          <span className="text-xs text-muted-foreground">{cmd.desc}</span>
        </button>
      ))}
    </div>
  );
}
