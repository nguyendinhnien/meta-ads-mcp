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
import { formatTimeRemainingTo } from "../utils/queue-actions-utils";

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
                        <TableHead className="w-4/5">Campaign</TableHead>
                        <TableHead className="">Ad Set</TableHead>
                        <TableHead className="">Requested At</TableHead>
                        <TableHead className="">Remain time</TableHead>
                        <TableHead className=""></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((row, index) => (
                        <TableRow key={`${row.target_id}-${index}`}>
                            <TableCell className="w-4/5">
                                <div className="font-medium">{row.campaign_name}</div>
                                <div className="text-xs text-muted-foreground">ID: {row.campaign_id}</div>
                            </TableCell>
                            <TableCell>
                                <div className="font-medium">{row.adset_name}</div>
                                <div hidden={!row.adset_id} className="text-xs text-muted-foreground">ID: {row.adset_id}</div>
                            </TableCell>
                            <TableCell>{row.date}</TableCell>
                            <TableCell>
                                {row.pending_action_expires_at
                                    ? formatTimeRemainingTo(row.pending_action_expires_at)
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