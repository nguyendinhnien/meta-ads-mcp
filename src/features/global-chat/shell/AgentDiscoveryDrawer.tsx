"use client";

import { useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AGENT_CATALOG } from "../lib/agent-catalog";
import { useAgentScope } from "../lib/use-agent-scope";
import type { AgentDescriptor, AgentId } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  onSchedule?: (agentId: AgentId) => void;
}

export function AgentDiscoveryDrawer({ open, onClose, onSchedule }: Props) {
  const { setActiveAgent } = useAgentScope();
  const [query, setQuery] = useState("");
  const isDevMode = process.env.NEXT_PUBLIC_DEV_MODE === "true";

  const filtered = AGENT_CATALOG.filter((a) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      a.displayName.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q)
    );
  });

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Chọn agent</DrawerTitle>
        </DrawerHeader>
        <div className="space-y-3 px-4 pb-4">
          <Input placeholder="Tìm agent theo tên / category" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="grid gap-3">
            {filtered.map((a) => (
              <AgentCard
                key={a.id}
                descriptor={a}
                onUseInChat={() => {
                  setActiveAgent(a.id);
                  onClose();
                }}
                onSchedule={a.schedulable && onSchedule ? () => onSchedule(a.id) : undefined}
                isDevMode={isDevMode}
              />
            ))}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function AgentCard({
  descriptor,
  onUseInChat,
  onSchedule,
  isDevMode,
}: {
  descriptor: AgentDescriptor;
  onUseInChat: () => void;
  onSchedule?: () => void;
  isDevMode: boolean;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="flex items-baseline justify-between">
        <h4 className="font-semibold">{descriptor.displayName}</h4>
        <span className="text-xs text-muted-foreground">{descriptor.category}</span>
      </div>
      <p className="text-sm">{descriptor.purpose}</p>
      {descriptor.goodFor.length > 0 && (
        <ul className="list-inside list-disc text-xs text-muted-foreground">
          {descriptor.goodFor.map((g) => <li key={g}>{g}</li>)}
        </ul>
      )}
      {descriptor.needs.length > 0 && (
        <p className="text-xs">
          <span className="font-medium">Cần: </span>
          {descriptor.needs.join(", ")}
        </p>
      )}
      <p className="text-xs italic text-amber-700 dark:text-amber-400">
        {descriptor.boundary}
      </p>
      {isDevMode && (
        <p className="text-[11px] text-muted-foreground">
          id: <code>{descriptor.id}</code>
        </p>
      )}
      <div className="flex gap-2 pt-1">
        <Button size="sm" onClick={onUseInChat}>Use in chat</Button>
        {onSchedule && <Button size="sm" variant="outline" onClick={onSchedule}>Schedule</Button>}
      </div>
    </div>
  );
}
