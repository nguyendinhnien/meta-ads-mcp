"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UaPerformanceEntityDto } from "@/lib/type-dashboard";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { toast } from "sonner";
import { formatCurrency } from "./PerformanceDetails.table";
import { AdjustCreativeConfirmDialog } from "./AdjustCreativeConfirmDialog";
import { SettingsIcon } from "lucide-react";

interface AdjustCreativeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: UaPerformanceEntityDto | null;
  viewType: "campaign" | "adset" | "ad";
  onActionComplete: () => void;
  onOpenBulkEdit?: () => void;
}

const getStatusVariant = (
  status?: string
): "default" | "secondary" | "destructive" => {
  if (!status) return "secondary";

  const statusLower = status.toLowerCase();
  if (statusLower === "active" || statusLower === "on") return "default";
  if (statusLower === "paused" || statusLower === "off") return "secondary";
  if (statusLower === "ended") return "destructive";

  return "secondary";
};

const formatStatus = (status?: string): string => {
  if (!status) return "Unknown";

  // Capitalize first letter
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
};

export function AdjustCreativeDialog({
  open,
  onOpenChange,
  item,
  viewType,
  onActionComplete,
  onOpenBulkEdit,
}: AdjustCreativeDialogProps) {
  const params = useSearchParams();
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const { doCreateQueueBulkFacebook } = useApiQueue();

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const handlePauseClick = () => {
    setConfirmDialogOpen(true);
  };

  const handleBudgetClick = () => {
    onOpenChange(false);
    onOpenBulkEdit?.();
  };

  const executePauseAction = async () => {
    if (!item) return;

    try {
      const payload = {
        ids: [item.id],
        status: "off"
      };

      const res = await doCreateQueueBulkFacebook({
        workspaceCode,
        adAccountId,
        type: viewType,
        action: "change_status",
        payload,
      });

      if (res.result === "success") {
        if (res.stats.total) {
          toast.success(
            res.stats.total + " queues created successfully." + (res.allowAutoApprove ? " Auto-approved" : " Waiting for approval (" + res.finalApproveRole + ")"),
          );
        } else if (res.stats.is_qc) {
          toast.success("Update successfully");
          const url = new URL(window.location.href);
          url.searchParams.set("rand", Math.random().toString());
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No queues created. Please check your selection.");
        }
        setConfirmDialogOpen(false);
        onActionComplete();
      }
    } catch (error) {
      console.error("Action execution error:", error);
      toast.error("An error occurred while executing the action");
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <SettingsIcon className="w-5 h-5" />
              Adjust Creative
            </DialogTitle>
            <DialogDescription>
              Make immediate adjustments to {item?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Current Status and Spending - Grid Layout */}
            <div className="grid grid-cols-2 gap-8">
              {/* Current Status Section */}
              <div className="space-y-2">
                <div className="text-md text-muted-foreground">
                  Current Status
                </div>
                <div>
                  <Badge variant={getStatusVariant(item?.status)}>
                    {formatStatus(item?.status)}
                  </Badge>
                </div>
              </div>

              {/* Current Spending Section */}
              <div className="space-y-2">
                <div className="text-md text-muted-foreground ">
                  Current Spending
                </div>
                <div className="font-semibold text-lg text-foreground">
                  {formatCurrency(item?.spend)}
                </div>
              </div>
            </div>

            {/* Quick Actions Section */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Quick Actions</h4>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handlePauseClick}
                  className="flex-1"
                  disabled={item?.status.toLowerCase() !== 'active'}
                >
                  Pause
                </Button>

                <>
                  <Button
                    variant="outline"
                    onClick={() => handleBudgetClick()}
                    className="flex-1"
                  >
                    Change Budget
                  </Button>
                </>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AdjustCreativeConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        item={item}
        viewType={viewType}
        action="pause"
        onConfirm={executePauseAction}
      />
    </>
  );
}