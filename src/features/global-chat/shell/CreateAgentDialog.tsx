"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { createAgentRequest, type AgentMutationInput } from "../lib/agent-mutations";
import { AgentForm } from "./AgentForm";
import type { AgentDescriptor } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: (agent: AgentDescriptor) => void;
}

export function CreateAgentDialog({ open, onClose, onCreated }: Props) {
  const handleSubmit = async (input: AgentMutationInput) => {
    const agent = await createAgentRequest(input);
    onCreated?.(agent);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tạo agent mới</DialogTitle>
        </DialogHeader>
        <AgentForm initial={null} submitLabel="Tạo agent" onSubmit={handleSubmit} onCancel={onClose} />
      </DialogContent>
    </Dialog>
  );
}
