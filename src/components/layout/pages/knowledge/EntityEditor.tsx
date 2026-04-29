"use client";
import { useState, type ReactNode } from "react";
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
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Generic editor shell shared by Apps and Metrics admin v2.
// Wraps form fields (passed as children) and renders the action bar +
// a confirmation dialog for delete/archive. Caller owns the form
// element + RHF context.
//
// Permission gating: hide submit/delete buttons when caller passes
// canEdit/canDelete=false (matches BE require_workspace_role split).

export type EntityEditorLabels = {
  submit: string;
  submitting: string;
  cancel: string;
  delete: string;
  deleteConfirmTitle: string;
  deleteConfirmDescription: string;
  deleteConfirmCancel: string;
  deleteConfirmConfirm: string;
};

export function EntityEditor({
  mode,
  isSubmitting,
  canEdit,
  canDelete,
  onCancel,
  onDelete,
  labels,
  children,
  className,
  testId,
}: {
  mode: "create" | "edit";
  isSubmitting: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onCancel: () => void;
  onDelete?: () => void | Promise<void>;
  labels: EntityEditorLabels;
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleConfirmedDelete = async () => {
    if (!onDelete) return;
    setConfirming(true);
    try {
      await onDelete();
    } finally {
      setConfirming(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6 p-6", className)} data-testid={testId}>
      {children}

      <div className="flex items-center justify-between gap-4 pt-4 border-t">
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            {labels.cancel}
          </Button>
          {canEdit && (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? labels.submitting : labels.submit}
            </Button>
          )}
        </div>
        {mode === "edit" && canDelete && onDelete && (
          <Button
            type="button"
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
            disabled={isSubmitting || confirming}
          >
            {labels.delete}
          </Button>
        )}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{labels.deleteConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {labels.deleteConfirmDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={confirming}>
              {labels.deleteConfirmCancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmedDelete();
              }}
              disabled={confirming}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {labels.deleteConfirmConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
