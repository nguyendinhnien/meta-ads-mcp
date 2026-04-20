"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SLASH_COMMANDS } from "../lib/slash-commands";
import { isMacPlatform } from "../lib/use-keyboard-shortcut";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function KeyboardHelpModal({ open, onClose }: Props) {
  const mod = typeof window !== "undefined" && isMacPlatform() ? "⌘" : "Ctrl";
  const shortcuts = [
    { keys: `${mod}+K`, desc: "New session" },
    { keys: `${mod}+Enter`, desc: "Force send (ignore IME)" },
    { keys: "Esc", desc: "Close modal / Stop stream / blur input" },
    { keys: `${mod}+/`, desc: "Show this help" },
    { keys: "↑", desc: "Edit last user message (when input empty)" },
    { keys: "Tab", desc: "Accept slash autocomplete" },
    { keys: "Shift+Enter", desc: "Newline" },
  ];
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shortcuts & Commands</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="shortcuts">
          <TabsList>
            <TabsTrigger value="shortcuts">Keyboard</TabsTrigger>
            <TabsTrigger value="commands">Slash commands</TabsTrigger>
          </TabsList>
          <TabsContent value="shortcuts" className="space-y-1 text-sm">
            {shortcuts.map((s) => (
              <div key={s.keys} className="flex justify-between border-b py-1.5">
                <code className="font-mono text-xs">{s.keys}</code>
                <span className="text-muted-foreground">{s.desc}</span>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="commands" className="space-y-1 text-sm">
            {SLASH_COMMANDS.map((c) => (
              <div key={c.cmd} className="flex justify-between border-b py-1.5">
                <code className="font-mono text-xs">{c.cmd}</code>
                <span className="text-muted-foreground">{c.desc}</span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
