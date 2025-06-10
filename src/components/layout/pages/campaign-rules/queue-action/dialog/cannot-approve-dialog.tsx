"use client";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircleIcon } from "lucide-react";

interface CannotApproveDialogProps {
    open: boolean;
    onClose: () => void;
    failReason: string | null;
}

export const CannotApproveDialog: React.FC<CannotApproveDialogProps> = ({
    open,
    onClose,
    failReason
}) => {
    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent
                className="w-full max-w-[65vw] lg:max-w-[55vw] max-h-[90vh] p-0"
                aria-describedby="conflict-description"
            >
                <DialogHeader className="p-6 pb-4 border-b">
                    <div className="flex items-start gap-3">
                        <div className="flex-1">
                            <DialogTitle className="text-xl font-semibold text-left">
                                {"Cannot Apply Action Now"}
                            </DialogTitle>
                            <DialogDescription id="conflict-description" className="text-left mt-2">
                                {failReason}
                            </DialogDescription>

                        </div>
                    </div>
                </DialogHeader>

                <DialogFooter className="p-6 pt-4 border-t bg-muted/20">
                    <div className="flex items-center justify-end w-full">
                        <DialogClose asChild>
                            <Button variant="outline">
                                Close
                            </Button>
                        </DialogClose>
                    </div>
                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
};

export default CannotApproveDialog;
