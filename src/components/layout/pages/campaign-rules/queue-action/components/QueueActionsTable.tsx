// components/queue-actions/QueueActionsTable.tsx
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { getRuleLabel } from "@/lib/campaign-rules";
import type { TargetPending } from "@/lib/types-rule";
import { formatTimeRemaining } from "../utils/queue-actions-utils";

export interface QueueActionsTableProps {
    data: TargetPending[];
    targetType: string;
    onActionClick: (row: TargetPending) => void;
}

function QueueActionsTable({ data, targetType, onActionClick }: QueueActionsTableProps) {
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{getRuleLabel("typeTarget", targetType)}</TableHead>
                        {targetType !== "campaign" && (
                            <TableHead>Campaign</TableHead>
                        )}
                        <TableHead>Requested At</TableHead>
                        <TableHead>Remain time</TableHead>
                        <TableHead></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((row, index) => (
                        <TableRow key={`${row.target_id}-${index}`}>
                            <TableCell>
                                <div className="font-medium">{row.target_name}</div>
                                <div className="text-xs text-muted-foreground">ID: {row.target_id}</div>
                            </TableCell>
                            {targetType !== "campaign" && (
                                <TableCell>
                                    <div className="font-medium">{row.target_parent_name}</div>
                                    <div className="text-xs text-muted-foreground">ID: {row.target_parent_id}</div>
                                </TableCell>
                            )}
                            <TableCell>{row.date}</TableCell>
                            <TableCell>
                                {row.rules.length > 0 && row.rules[0].pending_actions.length > 0
                                    ? formatTimeRemaining(row.rules[0].pending_actions[0].remaining_time)
                                    : "No pending actions"
                                }
                            </TableCell>
                            <TableCell className="space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onActionClick(row)}
                                >
                                    Action
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

QueueActionsTable.displayName = "QueueActionsTable";
export default QueueActionsTable;