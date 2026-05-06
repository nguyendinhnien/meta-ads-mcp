"use client";
import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useApiPrinciple } from "@/lib/hooks/use-api-principle";
import { canManagePrincipleLifecycle } from "@/lib/hooks/use-principle-approval";
import type { Principle } from "@/lib/types/principle";
import { VI_LABELS } from "./strings";

// Renders the Archive / Restore action for a principle. The label flips
// based on `principle.status`, and the whole button is hidden when the
// caller lacks governance permission — operators see no affordance, BE
// also enforces the same allowlist server-side.
//
// `governanceRole` comes from /auth/me; fallback to `permission.admin === 1`
// preserves access for legacy admin users whose governance membership
// hasn't been provisioned yet (the BE guard still runs and is the source
// of truth — this is a UX gate only).
export function LifecycleActionButton({
  principle,
  governanceRole,
  permissionAdmin,
  onSuccess,
}: {
  principle: Principle;
  governanceRole: string | null | undefined;
  permissionAdmin: number | undefined;
  onSuccess?: (next: Principle | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [acting, setActing] = useState(false);
  const { archivePrinciple, restorePrinciple } = useApiPrinciple();

  const allowed =
    canManagePrincipleLifecycle(governanceRole) || permissionAdmin === 1;
  if (!allowed) return null;

  const isArchived = principle.status === "archived";
  const label = isArchived ? VI_LABELS.btn_restore : VI_LABELS.btn_archive;
  const dialogTitle = isArchived
    ? VI_LABELS.dialog_restore_title
    : VI_LABELS.dialog_archive_title;
  const dialogDesc = isArchived
    ? VI_LABELS.dialog_restore_desc
    : VI_LABELS.dialog_archive_desc;

  const handleConfirm = async () => {
    setActing(true);
    const res = isArchived
      ? await restorePrinciple(principle.id)
      : await archivePrinciple(principle.id);
    setActing(false);
    if (res?.result !== "success") {
      toast.error(res?.error || VI_LABELS.toast_error_generic);
      return;
    }
    setOpen(false);
    toast.success(
      isArchived
        ? VI_LABELS.toast_restore_success
        : VI_LABELS.toast_archive_success,
    );
    if (onSuccess) {
      const next = "principle" in res && res.principle
        ? (res.principle as Principle)
        : null;
      onSuccess(next);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={isArchived ? "outline" : "destructive"}>{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDesc}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={acting}>
            {VI_LABELS.btn_cancel}
          </Button>
          <Button
            variant={isArchived ? "default" : "destructive"}
            onClick={handleConfirm}
            disabled={acting}
          >
            {VI_LABELS.btn_confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
