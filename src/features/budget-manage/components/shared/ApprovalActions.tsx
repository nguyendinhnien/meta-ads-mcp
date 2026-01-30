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
import { useBudgetRole } from "../../contexts/BudgetManageContext";

interface ApprovalActionsProps {
  itemName: string;
  onApprove?: () => void;
  onReject?: () => void;
  onRequestChanges?: () => void;
  showRequestChanges?: boolean;
}

export const ApprovalActions = ({
  itemName,
  onApprove,
  onReject,
  onRequestChanges,
  showRequestChanges = true,
}: ApprovalActionsProps) => {
  const { role, getRoleLabel } = useBudgetRole();
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [changesDialogOpen, setChangesDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [changesRequested, setChangesRequested] = useState("");

  const handleApprove = () => {
    toast.success(`${itemName} has been approved by ${getRoleLabel(role)}.`);
    onApprove?.();
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    toast.success(`${itemName} has been rejected by ${getRoleLabel(role)}.`);
    setRejectDialogOpen(false);
    setRejectReason("");
    onReject?.();
  };

  const handleRequestChanges = () => {
    if (!changesRequested.trim()) {
      toast.error("Please specify what changes are needed.");
      return;
    }
    toast.success(`Changes requested for ${itemName}. Requester has been notified.`);
    setChangesDialogOpen(false);
    setChangesRequested("");
    onRequestChanges?.();
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="default"
          onClick={handleApprove}
          className="gap-1 bg-emerald-600 hover:bg-emerald-700"
        >
          <CheckIcon className="h-3.5 w-3.5" />
          Approve
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setRejectDialogOpen(true)}
          className="gap-1"
        >
          <XIcon className="h-3.5 w-3.5" />
          Reject
        </Button>
        {showRequestChanges && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setChangesDialogOpen(true)}
            className="gap-1"
          >
            <MessageSquareIcon className="h-3.5 w-3.5" />
            Request Changes
          </Button>
        )}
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
