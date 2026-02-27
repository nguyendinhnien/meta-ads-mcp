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
import { UaPerformanceEntityDto } from "@/lib/type-dashboard";

interface AdjustCreativeConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: UaPerformanceEntityDto | null;
  viewType: "campaign" | "adset" | "ad";
  action: "pause" | "increase_budget" | "decrease_budget" | null;
  percentage?: number;
  onConfirm: () => Promise<void>;
}

const getConfirmationMessage = (
  action: string | null,
  itemName?: string,
  viewType?: string
): string => {
  if (!action || !itemName) return "";

  const entityLabel = viewType === "campaign" ? "campaign" : viewType === "adset" ? "ad set" : "ad";

  switch (action) {
    case "pause":
      return `You are turning OFF 1 ${entityLabel}`;
    default:
      return `Are you sure you want to perform this action on '${itemName}'?`;
  }
};

export function AdjustCreativeConfirmDialog({
  open,
  onOpenChange,
  item,
  viewType,
  action,
  percentage,
  onConfirm,
}: AdjustCreativeConfirmDialogProps) {
  const [isExecuting, setIsExecuting] = useState(false);

  const handleConfirm = async () => {
    setIsExecuting(true);
    try {
      await onConfirm();
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Change {viewType === "campaign" ? "campaign" : viewType === "adset" ? "ad set" : "ad"} status</AlertDialogTitle>
          <AlertDialogDescription>
            {getConfirmationMessage(action, item?.name, viewType)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isExecuting}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={isExecuting}>
            {isExecuting ? "Processing..." : "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
