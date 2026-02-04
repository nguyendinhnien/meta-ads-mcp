import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckIcon, MessageSquareIcon, SendIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { UserRole } from "../../budget-manage-types";
import { useBudgetRole } from "../../contexts/BudgetManageContext";
import { BUDGET_MANAGE_ROLE_FINANCE } from "../../budget-manage-constants";

interface ApprovalActionsProps {
  itemName: string;
  role: UserRole;
  onApprove?: () => void;
  onReject?: (reason: string) => void;
  onRequestChanges?: (reason: string) => void;
}

export const ApprovalActions = ({
  itemName,
  role,
  onApprove,
  onReject,
  onRequestChanges,
}: ApprovalActionsProps) => {
  const { getRoleLabel } = useBudgetRole();
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [changesDialogOpen, setChangesDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [changesRequested, setChangesRequested] = useState("");

  const handleApprove = () => {
    const itemCount = itemName.match(/\((\d+) items\)/)?.[1];
    const message = itemCount
      ? `${itemCount} items approved by ${getRoleLabel(role)}.`
      : `${itemName} has been approved by ${getRoleLabel(role)}.`;
    toast.success(message);
    onApprove?.();
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    const itemCount = itemName.match(/\((\d+) items\)/)?.[1];
    const message = itemCount
      ? `${itemCount} items rejected by ${getRoleLabel(role)}.`
      : `${itemName} has been rejected by ${getRoleLabel(role)}.`;
    toast.success(message);
    setRejectDialogOpen(false);
    setRejectReason("");
    onReject?.(rejectReason);
  };

  const handleRequestChanges = () => {
    if (!changesRequested.trim()) {
      toast.error("Please specify what changes are needed.");
      return;
    }
    const itemCount = itemName.match(/\((\d+) items\)/)?.[1];
    const message = itemCount
      ? `Changes requested for ${itemCount} items. Requester has been notified.`
      : `Changes requested for ${itemName}. Requester has been notified.`;
    toast.success(message);
    setChangesDialogOpen(false);
    setChangesRequested("");
    onRequestChanges?.(changesRequested);
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <div hidden={role === BUDGET_MANAGE_ROLE_FINANCE} >
          Awaiting Finance
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="default"
            onClick={handleApprove}
            disabled={role !== BUDGET_MANAGE_ROLE_FINANCE}
            className="gap-1 bg-emerald-600 hover:bg-emerald-700"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setChangesDialogOpen(true)}
            disabled={role !== BUDGET_MANAGE_ROLE_FINANCE}
            className="gap-1 text-amber-500 hover:text-amber-700  border-amber-500"
          >
            <MessageSquareIcon className="h-3.5 w-3.5" />
            Change
          </Button>
          <Button
            size="sm"
            variant="default"
            onClick={() => setRejectDialogOpen(true)}
            disabled={role !== BUDGET_MANAGE_ROLE_FINANCE}
            className="gap-1 bg-rose-600 hover:bg-rose-700"
          >
            <XIcon className="h-3.5 w-3.5" />
            Reject
          </Button>
        </div>
      </div>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {itemName}</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this request. The requester will be notified.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rejectReason">Reason for Rejection</Label>
            <Textarea
              id="rejectReason"
              placeholder="Enter the reason for rejection..."
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} className="gap-1">
              <XIcon className="h-4 w-4" />
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request Changes Dialog */}
      <Dialog open={changesDialogOpen} onOpenChange={setChangesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Changes for {itemName}</DialogTitle>
            <DialogDescription>
              Specify what changes are needed. The requester will be notified and can resubmit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="changesRequested">Required Changes</Label>
            <Textarea
              id="changesRequested"
              placeholder="Describe the changes needed..."
              rows={4}
              value={changesRequested}
              onChange={(e) => setChangesRequested(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChangesDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRequestChanges} className="gap-1">
              <SendIcon className="h-4 w-4" />
              Send Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
