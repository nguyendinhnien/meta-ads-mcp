"use client";

import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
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
import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

export type DeleteTarget = {
  path: string;
  type: "file" | "folder";
};

type ClaudeFilesDeleteDialogProps = {
  target: DeleteTarget | null; // null = dialog closed
  onClose: () => void;
  onSuccess: () => void;
};

export function ClaudeFilesDeleteDialog({
  target,
  onClose,
  onSuccess,
}: ClaudeFilesDeleteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const displayName = target?.path.split("/").pop() ?? target?.path;
  const isFolder = target?.type === "folder";

  const handleConfirm = async () => {
    if (!target) return;
    setIsDeleting(true);
    try {
      const endpoint = isFolder
        ? `${generateBaseApiTrackingUrl()}/claude-files/folders/${encodeURIComponent(target.path)}`
        : `${generateBaseApiTrackingUrl()}/claude-files/files/${encodeURIComponent(target.path)}`;
      await axiosInstance.delete(endpoint);
      toast.success(`Deleted: ${displayName}`);
      onClose();
      onSuccess();
    } catch {
      toast.error("Delete failed. The backend endpoint may not be available yet.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete {isFolder ? "folder" : "file"}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete{" "}
            {isFolder ? (
              <>
                the folder{" "}
                <span className="font-medium">{displayName}</span> and all
                its contents
              </>
            ) : (
              <span className="font-medium">{displayName}</span>
            )}
            . This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting && (
              <Loader2Icon className="size-3 mr-1 animate-spin" />
            )}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
