"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { AGENT_CRUD_DISABLED_TOOLTIP, AGENT_CRUD_ENABLED } from "../lib/agent-crud-capability";
import { deleteAgentRequest } from "../lib/agent-mutations";
import type { AgentDescriptor } from "@/lib/types/agent-objects";

interface Props {
  agent: AgentDescriptor | null;
  open: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteAgentDialog({ agent, open, onClose, onDeleted }: Props) {
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expected = agent?.displayName ?? "";
  const matches = confirm.trim() === expected;
  const isLocked = !AGENT_CRUD_ENABLED;

  const handleDelete = async () => {
    if (!agent || !matches || isLocked) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAgentRequest(agent.id);
      onDeleted?.();
      onClose();
      setConfirm("");
    } catch (err) {
      setError((err as Error).message ?? "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      onClose();
      setConfirm("");
      setError(null);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xoá agent {agent?.displayName ?? ""}?</AlertDialogTitle>
          <AlertDialogDescription>
            Hành động không thể hoàn tác. Mọi schedule + history liên kết với agent này sẽ
            mất quyền truy cập. Gõ lại tên agent để xác nhận.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="confirm-name" className="text-xs text-muted-foreground">
            Gõ <code className="font-mono">{expected}</code>
          </Label>
          <Input
            id="confirm-name"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={expected}
            autoComplete="off"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
            disabled={!matches || deleting || isLocked}
            title={isLocked ? AGENT_CRUD_DISABLED_TOOLTIP : undefined}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? "Đang xoá…" : "Xoá agent"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
