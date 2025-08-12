"use client";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PendingActionDetail } from "@/lib/types-rule";

export interface QueueCannotApproveDialogProps {
    open: boolean;
    onClose: () => void;
    failDetails: PendingActionDetail[];
}

const getBlockEnumDescription = (blockEnum: string | null) => {
    if (!blockEnum) return "";
    const enumDescriptions: Record<string, string> = {
        "global_cap": "Please edit budget global cap if you want to apply these actions",
        "global_floor": "Please edit budget global floor if you want to apply these actions",
        "local_cap": "Please edit budget local cap if you want to apply these actions",
        "local_floor": "Please edit budget local floor if you want to apply these actions",
        "local_limit_value": "Please edit budget local value limit if you want to apply these actions",
        "local_limit_percentage": "Please edit budget local percentage limit if you want to apply these actions"
    };
    return enumDescriptions[blockEnum] || "";
};

const getUniqueBlockReasons = (failDetails: PendingActionDetail[]) => {
    return [...new Set(
        failDetails
            .map(item => item.block_enum)
            .filter(enumValue => Boolean(enumValue))
            .map(enumValue => getBlockEnumDescription(enumValue))
            .filter(description => description !== "")
    )];
};

function QueueCannotApproveDialog({ open, onClose, failDetails }: QueueCannotApproveDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent
                className="w-full max-w-[90vw] lg:max-w-[80vw] max-h-[85vh] overflow-y-auto p-6 dark:border-gray-500"
                aria-describedby="conflict-description"
            >
                <DialogHeader className="p-6 pb-4 border-b">
                    <div className="flex items-start gap-3">
                        <div className="flex-1">
                            <DialogTitle className="text-xl font-semibold text-left">
                                {"Cannot Apply Action Now"}
                            </DialogTitle>
                        </div>
                    </div>
                </DialogHeader>

                <div className="overflow-y-auto mt-4">
                    <div className="py-2 px-4 font-semibold text-lg">
                        Apply these actions could violate limit change.
                    </div>
                    <div className="py-2 px-4 font-semibold text-lg">
                        {getUniqueBlockReasons(failDetails).length > 0 ? (
                            <div>
                                <ul className="list-disc list-inside space-y-1">
                                    {getUniqueBlockReasons(failDetails).map((reason, index) => (
                                        <li key={index}>{reason}</li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            "The following issues prevent this action from being approved:"
                        )}
                    </div>
                    <br />
                    <div className="mb-6 border rounded-md overflow-hidden">

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Target Name</TableHead>
                                    <TableHead>Current State</TableHead>
                                    <TableHead>New State</TableHead>
                                    <TableHead>Value Change</TableHead>
                                    <TableHead>Fail reason</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {failDetails.map((relativeAction, relativeIndex) => (
                                    <TableRow key={relativeIndex}                                    >
                                        <TableCell>{relativeAction.target_name}</TableCell>
                                        <TableCell>{relativeAction.budget_current}</TableCell>
                                        <TableCell>{relativeAction.budget_estimated} {relativeAction.status_update && `(${relativeAction.status_update})`}</TableCell>
                                        <TableCell>{relativeAction.value_change}</TableCell>
                                        <TableCell>{relativeAction.fail_reason || ''}</TableCell>
                                    </TableRow>
                                ))}

                            </TableBody>
                        </Table>
                    </div>
                </div>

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
}

QueueCannotApproveDialog.displayName = "QueueCannotApproveDialog";

export default QueueCannotApproveDialog;
